import { z } from "zod";
import { withTenant } from "@/lib/db";
import { apiOk, requireApiAuth, handleRouteError, logAudit } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const auth = await requireApiAuth("students.read");
    if (auth.error) return auth.error;
    const { tenantId } = auth.session;

    const url = new URL(req.url);
    const search = url.searchParams.get("search")?.trim() ?? "";
    const classLevelId = url.searchParams.get("classLevelId") ?? "";
    const status = url.searchParams.get("status") ?? "";

    const data = await withTenant(tenantId, async (tx) => {
      const [students, classes, academicYear] = await Promise.all([
        tx.student.findMany({
          where: {
            tenantId,
            ...(status ? { status: status as "ACTIVE" | "INACTIVE" | "TRANSFERRED" } : {}),
            ...(search
              ? {
                  OR: [
                    { name: { contains: search, mode: "insensitive" } },
                    { nameBn: { contains: search, mode: "insensitive" } },
                    { studentNumber: { contains: search, mode: "insensitive" } },
                    { guardianPhone: { contains: search, mode: "insensitive" } },
                  ],
                }
              : {}),
            ...(classLevelId
              ? { enrollments: { some: { classLevelId, isActive: true } } }
              : {}),
          },
          include: {
            enrollments: {
              where: { isActive: true },
              include: { classLevel: true, section: true, academicYear: true },
              take: 1,
            },
            invoices: { select: { dueAmount: true, totalAmount: true } },
            examResults: { orderBy: { createdAt: "desc" }, take: 1 },
          },
          orderBy: { createdAt: "desc" },
        }),
        tx.classLevel.findMany({
          where: { tenantId },
          include: { sections: true },
          orderBy: { sortOrder: "asc" },
        }),
        tx.academicYear.findFirst({ where: { tenantId, isCurrent: true } }),
      ]);

      return { students, classes, academicYear };
    });

    return apiOk(data);
  } catch (err) {
    return handleRouteError(err);
  }
}

const createStudentSchema = z.object({
  name: z.string().min(2),
  nameBn: z.string().min(2),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).default("MALE"),
  bloodGroup: z.string().optional(),
  fatherName: z.string().min(2),
  motherName: z.string().optional(),
  guardianPhone: z.string().min(6),
  presentAddress: z.string().optional(),
  classLevelId: z.string().uuid(),
  sectionId: z.string().uuid().optional().nullable(),
  scholarshipType: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const auth = await requireApiAuth("students.create");
    if (auth.error) return auth.error;
    const { tenantId, userId, tenantSlug } = auth.session;

    const parsed = createStudentSchema.parse(await req.json());

    const created = await withTenant(tenantId, async (tx) => {
      const year = await tx.academicYear.findFirst({ where: { tenantId, isCurrent: true } });
      const count = await tx.student.count({ where: { tenantId } });
      const rollCount = year
        ? await tx.enrollment.count({
            where: { tenantId, classLevelId: parsed.classLevelId, academicYearId: year.id },
          })
        : count;

      const studentNumber = `${tenantSlug.slice(0, 2).toUpperCase()}-${year?.name ?? "2026"}-${String(count + 1).padStart(3, "0")}`;

      const student = await tx.student.create({
        data: {
          tenantId,
          studentNumber,
          name: parsed.name,
          nameBn: parsed.nameBn,
          gender: parsed.gender,
          bloodGroup: parsed.bloodGroup || null,
          fatherName: parsed.fatherName,
          motherName: parsed.motherName || null,
          guardianPhone: parsed.guardianPhone,
          presentAddress: parsed.presentAddress || null,
          scholarshipType: parsed.scholarshipType || null,
          status: "ACTIVE",
        },
      });

      if (year) {
        await tx.enrollment.create({
          data: {
            tenantId,
            studentId: student.id,
            academicYearId: year.id,
            classLevelId: parsed.classLevelId,
            sectionId: parsed.sectionId || null,
            rollNo: rollCount + 1,
          },
        });
      }

      return student;
    });

    await logAudit({
      tenantId,
      actorId: userId,
      action: "STUDENT_CREATED",
      entityType: "STUDENT",
      entityId: created.id,
      details: { studentNumber: created.studentNumber },
    });

    return apiOk(created, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}

const patchStudentSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["ACTIVE", "INACTIVE", "PROMOTED", "TRANSFERRED", "GRADUATED", "WITHDRAWN"]).optional(),
  scholarshipType: z.string().optional().nullable(),
});

export async function PATCH(req: Request) {
  try {
    const auth = await requireApiAuth("students.update");
    if (auth.error) return auth.error;
    const { tenantId, userId } = auth.session;

    const parsed = patchStudentSchema.parse(await req.json());
    const updated = await withTenant(tenantId, (tx) =>
      tx.student.update({
        where: { id: parsed.id },
        data: {
          ...(parsed.status ? { status: parsed.status } : {}),
          ...(parsed.scholarshipType !== undefined ? { scholarshipType: parsed.scholarshipType } : {}),
        },
      })
    );

    await logAudit({
      tenantId,
      actorId: userId,
      action: "STUDENT_UPDATED",
      entityType: "STUDENT",
      entityId: parsed.id,
    });

    return apiOk(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}
