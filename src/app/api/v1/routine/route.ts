import { z } from "zod";
import { withTenant } from "@/lib/db";
import { apiOk, apiError, requireApiAuth, handleRouteError, logAudit } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const auth = await requireApiAuth("routine.read");
    if (auth.error) return auth.error;
    const { tenantId } = auth.session;

    const url = new URL(req.url);
    const sectionId = url.searchParams.get("sectionId") || undefined;

    const data = await withTenant(tenantId, async (tx) => {
      const [sections, subjects, teachers, entries] = await Promise.all([
        tx.section.findMany({
          where: { tenantId },
          include: { classLevel: true },
          orderBy: { classLevel: { sortOrder: "asc" } },
        }),
        tx.subject.findMany({ where: { tenantId }, orderBy: { name: "asc" } }),
        tx.employee.findMany({ where: { tenantId, category: "TEACHER", isActive: true } }),
        tx.routineEntry.findMany({
          where: { tenantId, ...(sectionId ? { sectionId } : {}) },
          include: {
            section: { include: { classLevel: true } },
            subject: true,
            teacher: true,
          },
          orderBy: [{ dayOfWeek: "asc" }, { periodNo: "asc" }],
        }),
      ]);
      return { sections, subjects, teachers, entries };
    });

    return apiOk(data);
  } catch (err) {
    return handleRouteError(err);
  }
}

const createRoutineSchema = z.object({
  sectionId: z.string().uuid(),
  subjectId: z.string().uuid(),
  teacherId: z.string().uuid().optional().nullable(),
  dayOfWeek: z.enum(["SUN", "MON", "TUE", "WED", "THU", "SAT"]),
  periodNo: z.coerce.number().int().min(1).max(8),
  startTime: z.string().min(4),
  endTime: z.string().min(4),
  roomNo: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const auth = await requireApiAuth("routine.manage");
    if (auth.error) return auth.error;
    const { tenantId, userId } = auth.session;

    const parsed = createRoutineSchema.parse(await req.json());

    const result = await withTenant(tenantId, async (tx) => {
      // Conflict detection #1: Teacher double-booked in same day/period
      if (parsed.teacherId) {
        const teacherConflict = await tx.routineEntry.findFirst({
          where: {
            tenantId,
            teacherId: parsed.teacherId,
            dayOfWeek: parsed.dayOfWeek,
            periodNo: parsed.periodNo,
            NOT: { sectionId: parsed.sectionId },
          },
          include: { section: { include: { classLevel: true } } },
        });
        if (teacherConflict) {
          return {
            conflict: `শিক্ষক এই সময়ে ইতিমধ্যে ${teacherConflict.section.classLevel.nameBn} (${teacherConflict.section.name})-এ ক্লাসে আছেন।`,
          };
        }
      }

      // Conflict detection #2: Room double-booked
      if (parsed.roomNo) {
        const roomConflict = await tx.routineEntry.findFirst({
          where: {
            tenantId,
            roomNo: parsed.roomNo,
            dayOfWeek: parsed.dayOfWeek,
            periodNo: parsed.periodNo,
            NOT: { sectionId: parsed.sectionId },
          },
          include: { section: { include: { classLevel: true } } },
        });
        if (roomConflict) {
          return {
            conflict: `রুম ${parsed.roomNo} এই সময়ে ${roomConflict.section.classLevel.nameBn} এর জন্য বরাদ্দ রয়েছে।`,
          };
        }
      }

      const entry = await tx.routineEntry.upsert({
        where: {
          tenantId_sectionId_dayOfWeek_periodNo: {
            tenantId,
            sectionId: parsed.sectionId,
            dayOfWeek: parsed.dayOfWeek,
            periodNo: parsed.periodNo,
          },
        },
        update: {
          subjectId: parsed.subjectId,
          teacherId: parsed.teacherId ?? null,
          startTime: parsed.startTime,
          endTime: parsed.endTime,
          roomNo: parsed.roomNo ?? null,
        },
        create: {
          tenantId,
          sectionId: parsed.sectionId,
          subjectId: parsed.subjectId,
          teacherId: parsed.teacherId ?? null,
          dayOfWeek: parsed.dayOfWeek,
          periodNo: parsed.periodNo,
          startTime: parsed.startTime,
          endTime: parsed.endTime,
          roomNo: parsed.roomNo ?? null,
        },
        include: { subject: true, teacher: true },
      });

      return { entry };
    });

    if ("conflict" in result && result.conflict) {
      return apiError("ROUTINE_CONFLICT", result.conflict, 409);
    }

    await logAudit({
      tenantId,
      actorId: userId,
      action: "ROUTINE_UPDATED",
      entityType: "ROUTINE_ENTRY",
      entityId: result.entry?.id,
    });

    return apiOk(result.entry, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const auth = await requireApiAuth("routine.manage");
    if (auth.error) return auth.error;
    const { tenantId } = auth.session;
    const id = new URL(req.url).searchParams.get("id");
    if (!id) return apiError("MISSING_ID", "Routine entry ID required.", 400);

    await withTenant(tenantId, (tx) => tx.routineEntry.delete({ where: { id } }));
    return apiOk({ deleted: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
