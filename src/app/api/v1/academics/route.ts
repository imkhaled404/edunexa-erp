import { z } from "zod";
import { withTenant } from "@/lib/db";
import { apiOk, apiError, requireApiAuth, handleRouteError, logAudit } from "@/lib/api";

export async function GET() {
  try {
    const auth = await requireApiAuth();
    if (auth.error) return auth.error;
    const { tenantId } = auth.session;

    const data = await withTenant(tenantId, async (tx) => {
      const [academicYears, classes, subjects, classSubjects, hifzRecords, students, teachers] =
        await Promise.all([
          tx.academicYear.findMany({ where: { tenantId }, orderBy: { startDate: "desc" } }),
          tx.classLevel.findMany({
            where: { tenantId },
            include: {
              sections: { include: { _count: { select: { enrollments: true } } } },
              _count: { select: { enrollments: true } },
            },
            orderBy: { sortOrder: "asc" },
          }),
          tx.subject.findMany({ where: { tenantId }, orderBy: { name: "asc" } }),
          tx.classSubject.findMany({
            where: { tenantId },
            include: { classLevel: true, subject: true, teacher: true },
          }),
          tx.hifzProgress.findMany({
            where: { tenantId },
            include: { student: { select: { id: true, name: true, nameBn: true, studentNumber: true } } },
            orderBy: { assessedAt: "desc" },
          }),
          tx.student.findMany({
            where: { tenantId, status: "ACTIVE" },
            select: { id: true, name: true, nameBn: true, studentNumber: true },
          }),
          tx.employee.findMany({
            where: { tenantId, category: "TEACHER", isActive: true },
            select: { id: true, name: true, nameBn: true },
          }),
        ]);
      return { academicYears, classes, subjects, classSubjects, hifzRecords, students, teachers };
    });

    return apiOk(data);
  } catch (err) {
    return handleRouteError(err);
  }
}

const createSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("class"),
    code: z.string().min(2),
    name: z.string().min(2),
    nameBn: z.string().min(2),
    sector: z.enum(["SCHOOL", "COLLEGE", "MADRASA", "KINDERGARTEN", "TECHNICAL", "COACHING"]).default("SCHOOL"),
    monthlyFee: z.coerce.number().min(0).default(1000),
    sortOrder: z.coerce.number().int().default(1),
  }),
  z.object({
    kind: z.literal("section"),
    classLevelId: z.string().uuid(),
    name: z.string().min(1),
    nameBn: z.string().optional(),
    groupName: z.string().default("General"),
    shift: z.enum(["MORNING", "DAY", "EVENING"]).default("MORNING"),
    roomNumber: z.string().optional(),
    classTeacher: z.string().optional(),
  }),
  z.object({
    kind: z.literal("subject"),
    code: z.string().min(2),
    name: z.string().min(2),
    nameBn: z.string().min(2),
    sector: z.enum(["SCHOOL", "COLLEGE", "MADRASA", "KINDERGARTEN", "TECHNICAL", "COACHING"]).default("SCHOOL"),
    isOptional: z.boolean().default(false),
    fullMarks: z.coerce.number().int().default(100),
  }),
  z.object({
    kind: z.literal("hifz"),
    studentId: z.string().uuid(),
    department: z.enum(["HIFZ", "NAZERA", "QAIDA"]).default("HIFZ"),
    paraNumber: z.coerce.number().int().min(1).max(30),
    surahName: z.string().min(2),
    ayahRange: z.string().optional(),
    sabaqStatus: z.enum(["EXCELLENT", "GOOD", "NEEDS_REVISION"]).default("GOOD"),
    tajweedNote: z.string().optional(),
  }),
]);

export async function POST(req: Request) {
  try {
    const auth = await requireApiAuth("academics.manage");
    if (auth.error) return auth.error;
    const { tenantId, userId, name } = auth.session;

    const parsed = createSchema.parse(await req.json());
    const result = await withTenant(tenantId, async (tx) => {
      if (parsed.kind === "class") {
        return tx.classLevel.create({
          data: {
            tenantId,
            code: parsed.code.toUpperCase(),
            name: parsed.name,
            nameBn: parsed.nameBn,
            sector: parsed.sector,
            monthlyFee: parsed.monthlyFee,
            sortOrder: parsed.sortOrder,
          },
        });
      }
      if (parsed.kind === "section") {
        return tx.section.create({
          data: {
            tenantId,
            classLevelId: parsed.classLevelId,
            name: parsed.name,
            nameBn: parsed.nameBn || parsed.name,
            groupName: parsed.groupName,
            shift: parsed.shift,
            roomNumber: parsed.roomNumber,
            classTeacher: parsed.classTeacher,
          },
        });
      }
      if (parsed.kind === "subject") {
        return tx.subject.create({
          data: {
            tenantId,
            code: parsed.code.toUpperCase(),
            name: parsed.name,
            nameBn: parsed.nameBn,
            sector: parsed.sector,
            isOptional: parsed.isOptional,
            fullMarks: parsed.fullMarks,
          },
        });
      }
      if (parsed.kind === "hifz") {
        return tx.hifzProgress.create({
          data: {
            tenantId,
            studentId: parsed.studentId,
            department: parsed.department,
            paraNumber: parsed.paraNumber,
            surahName: parsed.surahName,
            ayahRange: parsed.ayahRange,
            sabaqStatus: parsed.sabaqStatus,
            tajweedNote: parsed.tajweedNote,
            assessedBy: name,
          },
        });
      }
      return null;
    });

    if (!result) return apiError("INVALID_KIND", "Unsupported academic entity", 400);

    await logAudit({
      tenantId,
      actorId: userId,
      action: `ACADEMIC_CREATED_${parsed.kind.toUpperCase()}`,
      entityType: parsed.kind.toUpperCase(),
      entityId: result.id,
    });

    return apiOk(result, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
