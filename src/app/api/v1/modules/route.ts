import { z } from "zod";
import { withTenant } from "@/lib/db";
import { apiOk, apiError, requireApiAuth, handleRouteError, logAudit } from "@/lib/api";
import { generateReceiptCode } from "@/lib/utils";

export async function GET() {
  try {
    const auth = await requireApiAuth();
    if (auth.error) return auth.error;
    const { tenantId } = auth.session;

    const data = await withTenant(tenantId, async (tx) => {
      const [books, loans, certificates, students, institution] = await Promise.all([
        tx.libraryBook.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" } }),
        tx.libraryLoan.findMany({
          where: { tenantId },
          include: { book: true, student: true },
          orderBy: { issuedAt: "desc" },
        }),
        tx.certificateRecord.findMany({
          where: { tenantId },
          include: {
            student: {
              include: {
                enrollments: { where: { isActive: true }, include: { classLevel: true, section: true }, take: 1 },
              },
            },
          },
          orderBy: { issuedAt: "desc" },
        }),
        tx.student.findMany({ where: { tenantId, status: "ACTIVE" }, orderBy: { studentNumber: "asc" } }),
        tx.institution.findFirst({ where: { tenantId } }),
      ]);
      return { books, loans, certificates, students, institution };
    });

    return apiOk(data);
  } catch (err) {
    return handleRouteError(err);
  }
}

const modSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add_book"),
    title: z.string().min(2),
    author: z.string().min(2),
    isbn: z.string().optional(),
    category: z.string().default("Academic"),
    totalCopies: z.coerce.number().int().min(1).default(1),
  }),
  z.object({
    action: z.literal("issue_book"),
    bookId: z.string().uuid(),
    studentId: z.string().uuid(),
    dueDate: z.string(),
  }),
  z.object({
    action: z.literal("return_book"),
    loanId: z.string().uuid(),
  }),
  z.object({
    action: z.literal("issue_certificate"),
    studentId: z.string().uuid(),
    type: z.enum(["TESTIMONIAL", "TRANSFER", "CHARACTER", "STUDY", "BONAFIDE", "EXPERIENCE", "SALARY"]),
    remarks: z.string().optional(),
  }),
]);

export async function POST(req: Request) {
  try {
    const auth = await requireApiAuth();
    if (auth.error) return auth.error;
    const { tenantId, userId, name } = auth.session;
    const parsed = modSchema.parse(await req.json());

    const result = await withTenant(tenantId, async (tx) => {
      if (parsed.action === "add_book") {
        return tx.libraryBook.create({
          data: {
            tenantId,
            title: parsed.title,
            author: parsed.author,
            isbn: parsed.isbn,
            category: parsed.category,
            totalCopies: parsed.totalCopies,
            available: parsed.totalCopies,
          },
        });
      }
      if (parsed.action === "issue_book") {
        const book = await tx.libraryBook.findFirst({ where: { id: parsed.bookId, tenantId } });
        if (!book || book.available < 1) throw new Error("OUT_OF_STOCK");
        await tx.libraryBook.update({
          where: { id: book.id },
          data: { available: { decrement: 1 } },
        });
        return tx.libraryLoan.create({
          data: {
            tenantId,
            bookId: book.id,
            studentId: parsed.studentId,
            dueDate: new Date(parsed.dueDate),
          },
        });
      }
      if (parsed.action === "return_book") {
        const loan = await tx.libraryLoan.findFirst({ where: { id: parsed.loanId, tenantId } });
        if (!loan || loan.returnedAt) throw new Error("INVALID_LOAN");
        const lateDays = Math.max(0, Math.floor((Date.now() - new Date(loan.dueDate).getTime()) / 86400000));
        const fine = lateDays * 10;
        await tx.libraryBook.update({
          where: { id: loan.bookId },
          data: { available: { increment: 1 } },
        });
        return tx.libraryLoan.update({
          where: { id: loan.id },
          data: { returnedAt: new Date(), fineAmount: fine },
        });
      }
      if (parsed.action === "issue_certificate") {
        const serialNo = generateReceiptCode("CERT");
        const verifyCode = `EDX-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
        return tx.certificateRecord.create({
          data: {
            tenantId,
            studentId: parsed.studentId,
            type: parsed.type,
            serialNo,
            verifyCode,
            remarks: parsed.remarks || "Issued from EduNexa Digital Certificate Hub",
            issuedBy: name,
          },
          include: { student: true },
        });
      }
      return null;
    });

    await logAudit({
      tenantId,
      actorId: userId,
      action: `MODULE_${parsed.action.toUpperCase()}`,
      entityType: "MODULE",
    });

    return apiOk(result, 201);
  } catch (err) {
    if (err instanceof Error && err.message === "OUT_OF_STOCK") {
      return apiError("OUT_OF_STOCK", "এই বইটির কোনো কপি বর্তমানে লাইব্রেরিতে নেই।", 400);
    }
    return handleRouteError(err);
  }
}
