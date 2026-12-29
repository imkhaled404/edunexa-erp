import { z } from "zod";
import { withTenant } from "@/lib/db";
import { apiOk, apiError, requireApiAuth, handleRouteError, logAudit } from "@/lib/api";
import { generateReceiptCode } from "@/lib/utils";

export async function GET() {
  try {
    const auth = await requireApiAuth("finance.read");
    if (auth.error) return auth.error;
    const { tenantId } = auth.session;

    const data = await withTenant(tenantId, async (tx) => {
      const [accounts, entries] = await Promise.all([
        tx.account.findMany({ where: { tenantId }, orderBy: { code: "asc" } }),
        tx.journalEntry.findMany({
          where: { tenantId },
          include: { lines: { include: { account: true } } },
          orderBy: [{ date: "desc" }, { createdAt: "desc" }],
          take: 50,
        }),
      ]);

      const totalAssets = accounts.filter((a) => a.type === "ASSET").reduce((s, a) => s + Number(a.balance), 0);
      const totalIncome = accounts.filter((a) => a.type === "INCOME").reduce((s, a) => s + Number(a.balance), 0);
      const totalExpense = accounts.filter((a) => a.type === "EXPENSE").reduce((s, a) => s + Number(a.balance), 0);

      return {
        summary: {
          totalAssets,
          totalIncome,
          totalExpense,
          netSurplus: totalIncome - totalExpense,
        },
        accounts,
        entries,
      };
    });

    return apiOk(data);
  } catch (err) {
    return handleRouteError(err);
  }
}

const voucherSchema = z.object({
  type: z.enum(["JOURNAL", "PAYMENT", "RECEIPT", "CONTRA"]),
  date: z.string(),
  description: z.string().min(3),
  debitAccountId: z.string().uuid(),
  creditAccountId: z.string().uuid(),
  amount: z.coerce.number().positive(),
  reference: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const auth = await requireApiAuth("finance.voucher.post");
    if (auth.error) return auth.error;
    const { tenantId, userId, name } = auth.session;

    const parsed = voucherSchema.parse(await req.json());
    if (parsed.debitAccountId === parsed.creditAccountId) {
      return apiError("SAME_ACCOUNT", "ডেবিট এবং ক্রেডিট হিসাব আলাদা হতে হবে।", 400);
    }

    const created = await withTenant(tenantId, async (tx) => {
      const prefix = parsed.type === "RECEIPT" ? "RV" : parsed.type === "PAYMENT" ? "PV" : parsed.type === "CONTRA" ? "CV" : "JV";
      const entry = await tx.journalEntry.create({
        data: {
          tenantId,
          voucherNo: generateReceiptCode(prefix),
          type: parsed.type,
          date: new Date(parsed.date),
          description: parsed.description,
          reference: parsed.reference || null,
          totalAmount: parsed.amount,
          createdBy: name,
          isPosted: true,
        },
      });
      await tx.journalLine.createMany({
        data: [
          { tenantId, entryId: entry.id, accountId: parsed.debitAccountId, debit: parsed.amount, credit: 0 },
          { tenantId, entryId: entry.id, accountId: parsed.creditAccountId, debit: 0, credit: parsed.amount },
        ],
      });

      const [debitAcc, creditAcc] = await Promise.all([
        tx.account.findUnique({ where: { id: parsed.debitAccountId } }),
        tx.account.findUnique({ where: { id: parsed.creditAccountId } }),
      ]);
      if (debitAcc) {
        const delta = debitAcc.type === "ASSET" || debitAcc.type === "EXPENSE" ? parsed.amount : -parsed.amount;
        await tx.account.update({ where: { id: debitAcc.id }, data: { balance: { increment: delta } } });
      }
      if (creditAcc) {
        const delta = creditAcc.type === "ASSET" || creditAcc.type === "EXPENSE" ? -parsed.amount : parsed.amount;
        await tx.account.update({ where: { id: creditAcc.id }, data: { balance: { increment: delta } } });
      }

      return entry;
    });

    await logAudit({
      tenantId,
      actorId: userId,
      action: "VOUCHER_POSTED",
      entityType: "JOURNAL_ENTRY",
      entityId: created.id,
      details: { voucherNo: created.voucherNo, amount: parsed.amount },
    });

    return apiOk(created, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
