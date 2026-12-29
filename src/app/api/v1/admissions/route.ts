import { z } from "zod";
import { withTenant } from "@/lib/db";
import { apiOk, apiError, requireApiAuth, handleRouteError, logAudit } from "@/lib/api";
import { generateReceiptCode } from "@/lib/utils";

export async function GET() {
  try {
    const auth = await requireApiAuth("admissions.read");
    if (auth.error) return auth.error;
    const { tenantId } = auth.session;

    const data = await withTenant(tenantId, async (tx) => {
      const [circulars, applications, classes] = await Promise.all([
        tx.admissionCircular.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" } }),
        tx.admissionApplication.findMany({
          where: { tenantId },
          include: { classLevel: true, circular: true },
          orderBy: { createdAt: "desc" },
        }),
        tx.classLevel.findMany({ where: { tenantId }, orderBy: { sortOrder: "asc" } }),
      ]);
      return { circulars, applications, classes };
    });

    return apiOk(data);
  } catch (err) {
    return handleRouteError(err);
  }
}

const createAppSchema = z.object({
  applicantName: z.string().min(2),
  applicantNameBn: z.string().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).default("MALE"),
  fatherName: z.string().min(2),
  motherName: z.string().optional(),
  guardianPhone: z.string().min(6),
  guardianEmail: z.string().optional(),
  address: z.string().optional(),
  previousSchool: z.string().optional(),
  desiredClass: z.string().min(1),
  classLevelId: z.string().uuid().optional().nullable(),
  quota: z.string().default("GENERAL"),
  birthRegNo: z.string().optional(),
  testScore: z.coerce.number().optional().nullable(),
});

export async function POST(req: Request) {
  try {
    const auth = await requireApiAuth("admissions.create");
    if (auth.error) return auth.error;
    const { tenantId, userId } = auth.session;

    const parsed = createAppSchema.parse(await req.json());
    const appNo = generateReceiptCode("APP");

    const created = await withTenant(tenantId, async (tx) => {
      const circular = await tx.admissionCircular.findFirst({ where: { tenantId, isPublished: true } });
      return tx.admissionApplication.create({
        data: {
          tenantId,
          circularId: circular?.id ?? null,
          classLevelId: parsed.classLevelId ?? null,
          applicationNo: appNo,
          applicantName: parsed.applicantName,
          applicantNameBn: parsed.applicantNameBn || parsed.applicantName,
          gender: parsed.gender,
          fatherName: parsed.fatherName,
          motherName: parsed.motherName,
          guardianPhone: parsed.guardianPhone,
          guardianEmail: parsed.guardianEmail,
          address: parsed.address,
          previousSchool: parsed.previousSchool,
          desiredClass: parsed.desiredClass,
          quota: parsed.quota,
          birthRegNo: parsed.birthRegNo,
          testScore: parsed.testScore ?? null,
          status: "APPLIED",
        },
      });
    });

    await logAudit({
      tenantId,
      actorId: userId,
      action: "ADMISSION_APPLICATION_CREATED",
      entityType: "ADMISSION_APPLICATION",
      entityId: created.id,
      details: { applicationNo: appNo },
    });

    return apiOk(created, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}

const patchAppSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["APPLIED", "VERIFIED", "INTERVIEW", "MERIT_LIST", "WAITING_LIST", "APPROVED", "ENROLLED", "REJECTED", "CANCELLED"]),
  testScore: z.coerce.number().optional().nullable(),
  feePaid: z.boolean().optional(),
  enrollNow: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  try {
    const auth = await requireApiAuth("admissions.manage");
    if (auth.error) return auth.error;
    const { tenantId, userId } = auth.session;

    const parsed = patchAppSchema.parse(await req.json());

    const result = await withTenant(tenantId, async (tx) => {
      const app = await tx.admissionApplication.findFirst({ where: { id: parsed.id, tenantId } });
      if (!app) throw new Error("NOT_FOUND");

      if (parsed.enrollNow) {
        if (app.status === "ENROLLED") {
          return { application: app, alreadyEnrolled: true };
        }
        const year = await tx.academicYear.findFirst({ where: { tenantId, isCurrent: true } });
        const cls =
          (app.classLevelId
            ? await tx.classLevel.findFirst({ where: { id: app.classLevelId, tenantId }, include: { sections: true } })
            : null) ??
          (await tx.classLevel.findFirst({ where: { tenantId }, include: { sections: true }, orderBy: { sortOrder: "asc" } }));

        if (!year || !cls) {
          throw new Error("NO_ACADEMIC_SETUP");
        }

        const existingCount = await tx.student.count({ where: { tenantId } });
        const rollCount = await tx.enrollment.count({ where: { tenantId, classLevelId: cls.id, academicYearId: year.id } });
        const studentNumber = `${auth.session.tenantSlug.slice(0, 2).toUpperCase()}-${year.name}-${String(existingCount + 1).padStart(3, "0")}`;

        const student = await tx.student.create({
          data: {
            tenantId,
            studentNumber,
            name: app.applicantName,
            nameBn: app.applicantNameBn || app.applicantName,
            gender: app.gender,
            birthRegNo: app.birthRegNo,
            fatherName: app.fatherName,
            motherName: app.motherName,
            guardianPhone: app.guardianPhone,
            presentAddress: app.address,
            previousSchool: app.previousSchool,
            status: "ACTIVE",
          },
        });

        await tx.enrollment.create({
          data: {
            tenantId,
            studentId: student.id,
            academicYearId: year.id,
            classLevelId: cls.id,
            sectionId: cls.sections[0]?.id ?? null,
            rollNo: rollCount + 1,
            groupName: cls.sections[0]?.groupName ?? "General",
          },
        });

        const updatedApp = await tx.admissionApplication.update({
          where: { id: app.id },
          data: { status: "ENROLLED", feePaid: true },
        });

        return { application: updatedApp, student };
      }

      const updatedApp = await tx.admissionApplication.update({
        where: { id: app.id },
        data: {
          status: parsed.status,
          ...(parsed.testScore !== undefined ? { testScore: parsed.testScore } : {}),
          ...(parsed.feePaid !== undefined ? { feePaid: parsed.feePaid } : {}),
        },
      });
      return { application: updatedApp };
    });

    await logAudit({
      tenantId,
      actorId: userId,
      action: parsed.enrollNow ? "ADMISSION_ENROLLED_TO_STUDENT" : "ADMISSION_STATUS_UPDATED",
      entityType: "ADMISSION_APPLICATION",
      entityId: parsed.id,
      details: { status: parsed.status, enrollNow: parsed.enrollNow },
    });

    return apiOk(result);
  } catch (err) {
    if (err instanceof Error && err.message === "NOT_FOUND") {
      return apiError("NOT_FOUND", "Admission application not found.", 404);
    }
    if (err instanceof Error && err.message === "NO_ACADEMIC_SETUP") {
      return apiError("SETUP_REQUIRED", "Please configure an academic year and class first.", 400);
    }
    return handleRouteError(err);
  }
}
