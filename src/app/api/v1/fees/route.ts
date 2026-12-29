import { z } from "zod";
import { withTenant } from "@/lib/db";
import { apiOk, apiError, requireApiAuth, handleRouteError, logAudit } from "@/lib/api";
import { generateReceiptCode } from "@/lib/utils";

export async function GET(req: Request) {
  try {
    const auth = await requireApiAuth("fees.read");
    if (auth.error) return auth.error;
    const { tenantId } = auth.session;

    const statusFilter = new URL(req.url).searchParams.get("status") || undefined;

    const data = await withTenant(tenantId, async (tx) => {
      const [structures, invoices, payments, classes, students] = await Promise.all([
        tx.feeStructure.findMany({
          where: { tenantId },
          include: { classLevel: true },
          orderBy: { createdAt: "desc" },
        }),
        tx.invoice.findMany({
          where: {
            tenantId,
            ...(statusFilter ? { status: statusFilter as "UNPAID" | "PARTIAL" | "PAID" | "WAIVED" } : {}),
          },
          include: {
            student: {
              include: {
                enrollments: { where: { isActive: true }, include: { classLevel: true, section: true }, take: 1 },
              },
            },
            lines: true,
            payments: true,
          },
          orderBy: { createdAt: "desc" },
        }),
        tx.payment.findMany({
          where: { tenantId },
          include: {
            student: true,
            invoice: true,
          },
          orderBy: { paidAt: "desc" },
          take: 40,
        }),
        tx.classLevel.findMany({ where: { tenantId }, orderBy: { sortOrder: "asc" } }),
        tx.student.findMany({ where: { tenantId, status: "ACTIVE" }, orderBy: { studentNumber: "asc" } }),
      ]);

      const totals = {
        totalBilled: invoices.reduce((s, i) => s + Number(i.totalAmount), 0),
        totalCollected: invoices.reduce((s, i) => s + Number(i.paidAmount), 0),
        totalDue: invoices.reduce((s, i) => s + Number(i.dueAmount), 0),
      };

      return { totals, structures, invoices, payments, classes, students };
    });

    return apiOk(data);
  } catch (err) {
    return handleRouteError(err);
  }
}

const feesActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_invoice"),
    studentId: z.string().uuid(),
    title: z.string().min(2),
    billingMonth: z.string().min(4),
    amount: z.coerce.number().positive(),
    discount: z.coerce.number().min(0).default(0),
    dueDate: z.string(),
  }),
  z.object({
    action: z.literal("generate_bulk_invoices"),
    classLevelId: z.string().uuid(),
    billingMonth: z.string().min(4),
    title: z.string().min(2),
    dueDate: z.string(),
  }),
  z.object({
    action: z.literal("collect_payment"),
    invoiceId: z.string().uuid(),
    amount: z.coerce.number().positive(),
    method: z.enum(["CASH", "BANK", "BKASH", "NAGAD", "ROCKET", "CARD", "ONLINE"]).default("CASH"),
    transactionId: z.string().optional(),
    notes: z.string().optional(),
  }),
]);

export async function POST(req: Request) {
  try {
    const auth = await requireApiAuth("fees.create");
    if (auth.error) return auth.error;
    const { tenantId, userId, name } = auth.session;

    const parsed = feesActionSchema.parse(await req.json());

    const result = await withTenant(tenantId, async (tx) => {
      if (parsed.action === "create_invoice") {
        const total = Math.max(0, parsed.amount - parsed.discount);
        const inv = await tx.invoice.create({
          data: {
            tenantId,
            studentId: parsed.studentId,
            invoiceNo: generateReceiptCode("INV"),
            title: parsed.title,
            titleBn: parsed.title,
            billingMonth: parsed.billingMonth,
            subtotal: parsed.amount,
            discount: parsed.discount,
            totalAmount: total,
            paidAmount: 0,
            dueAmount: total,
            dueDate: new Date(parsed.dueDate),
            status: total === 0 ? "WAIVED" : "UNPAID",
          },
        });
        await tx.invoiceLine.create({
          data: { tenantId, invoiceId: inv.id, description: parsed.title, amount: parsed.amount },
        });
        return inv;
      }

      if (parsed.action === "generate_bulk_invoices") {
        const cls = await tx.classLevel.findFirst({ where: { id: parsed.classLevelId, tenantId } });
        if (!cls) throw new Error("NOT_FOUND");
        const enrollments = await tx.enrollment.findMany({
          where: { tenantId, classLevelId: cls.id, isActive: true },
        });
        let createdCount = 0;
        for (const en of enrollments) {
          const exists = await tx.invoice.findFirst({
            where: { tenantId, studentId: en.studentId, billingMonth: parsed.billingMonth, title: parsed.title },
          });
          if (exists) continue;
          const amt = Number(cls.monthlyFee);
          const inv = await tx.invoice.create({
            data: {
              tenantId,
              studentId: en.studentId,
              invoiceNo: generateReceiptCode("INV"),
              title: parsed.title,
              titleBn: parsed.title,
              billingMonth: parsed.billingMonth,
              subtotal: amt,
              totalAmount: amt,
              paidAmount: 0,
              dueAmount: amt,
              dueDate: new Date(parsed.dueDate),
              status: "UNPAID",
            },
          });
          await tx.invoiceLine.create({
            data: { tenantId, invoiceId: inv.id, description: `Monthly Tuition — ${cls.nameBn}`, amount: amt },
          });
          createdCount++;
        }
        return { createdCount };
      }

      if (parsed.action === "collect_payment") {
        const inv = await tx.invoice.findFirst({ where: { id: parsed.invoiceId, tenantId } });
        if (!inv) throw new Error("NOT_FOUND");
        const currentDue = Number(inv.dueAmount);
        if (parsed.amount > currentDue + 0.01) {
          throw new Error("OVERPAYMENT");
        }

        const receiptNo = generateReceiptCode("RCP");
        const payment = await tx.payment.create({
          data: {
            tenantId,
            invoiceId: inv.id,
            studentId: inv.studentId,
            receiptNo,
            amount: parsed.amount,
            method: parsed.method,
            transactionId: parsed.transactionId || null,
            collectedBy: name,
            notes: parsed.notes || null,
          },
          include: { student: true, invoice: true },
        });

        const newPaid = Number(inv.paidAmount) + parsed.amount;
        const newDue = Math.max(0, Number(inv.totalAmount) - newPaid);
        await tx.invoice.update({
          where: { id: inv.id },
          data: {
            paidAmount: newPaid,
            dueAmount: newDue,
            status: newDue === 0 ? "PAID" : "PARTIAL",
          },
        });

        // Auto-post Accounting Journal Entry (Cash/Bank Dr, Tuition Income Cr)
        const debitCode = parsed.method === "CASH" ? "1001" : "1002";
        const [debitAcc, incomeAcc] = await Promise.all([
          tx.account.findFirst({ where: { tenantId, code: debitCode } }),
          tx.account.findFirst({ where: { tenantId, code: "4001" } }),
        ]);
        if (debitAcc && incomeAcc) {
          const je = await tx.journalEntry.create({
            data: {
              tenantId,
              voucherNo: generateReceiptCode("RV"),
              type: "RECEIPT",
              date: new Date(),
              description: `Fee collection (${parsed.method}) — ${inv.invoiceNo}`,
              reference: receiptNo,
              totalAmount: parsed.amount,
              createdBy: name,
            },
          });
          await tx.journalLine.createMany({
            data: [
              { tenantId, entryId: je.id, accountId: debitAcc.id, debit: parsed.amount, credit: 0 },
              { tenantId, entryId: je.id, accountId: incomeAcc.id, debit: 0, credit: parsed.amount },
            ],
          });
          await tx.account.update({
            where: { id: debitAcc.id },
            data: { balance: { increment: parsed.amount } },
          });
          await tx.account.update({
            where: { id: incomeAcc.id },
            data: { balance: { increment: parsed.amount } },
          });
        }

        return payment;
      }

      return null;
    });

    await logAudit({
      tenantId,
      actorId: userId,
      action: `FEES_${parsed.action.toUpperCase()}`,
      entityType: "FINANCE",
    });

    return apiOk(result, 201);
  } catch (err) {
    if (err instanceof Error && err.message === "NOT_FOUND") {
      return apiError("NOT_FOUND", "Invoice or class not found.", 404);
    }
    if (err instanceof Error && err.message === "OVERPAYMENT") {
      return apiError("OVERPAYMENT", "পেমেন্টের পরিমাণ বকেয়ার চেয়ে বেশি হতে পারবে না।", 400);
    }
    return handleRouteError(err);
  }
}
