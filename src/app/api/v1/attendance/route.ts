import { z } from "zod";
import { withTenant } from "@/lib/db";
import { apiOk, requireApiAuth, handleRouteError, logAudit } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const auth = await requireApiAuth("attendance.read");
    if (auth.error) return auth.error;
    const { tenantId } = auth.session;

    const url = new URL(req.url);
    const dateStr = url.searchParams.get("date");
    const sectionId = url.searchParams.get("sectionId") || undefined;
    const targetDate = dateStr ? new Date(dateStr) : new Date();
    targetDate.setUTCHours(0, 0, 0, 0);

    const data = await withTenant(tenantId, async (tx) => {
      const [sections, enrollments, studentRecords, employees, staffRecords, allStudentRecords] =
        await Promise.all([
          tx.section.findMany({
            where: { tenantId },
            include: { classLevel: true },
            orderBy: { classLevel: { sortOrder: "asc" } },
          }),
          tx.enrollment.findMany({
            where: { tenantId, isActive: true, ...(sectionId ? { sectionId } : {}) },
            include: { student: true, classLevel: true, section: true },
            orderBy: { rollNo: "asc" },
          }),
          tx.attendanceRecord.findMany({
            where: { tenantId, date: targetDate, studentId: { not: null } },
          }),
          tx.employee.findMany({ where: { tenantId, isActive: true }, orderBy: { employeeCode: "asc" } }),
          tx.attendanceRecord.findMany({
            where: { tenantId, date: targetDate, employeeId: { not: null } },
          }),
          tx.attendanceRecord.findMany({
            where: { tenantId, studentId: { not: null } },
            select: { studentId: true, status: true },
          }),
        ]);

      // Calculate per-student attendance %
      const pctMap: Record<string, { present: number; total: number; pct: number }> = {};
      for (const r of allStudentRecords) {
        if (!r.studentId) continue;
        if (!pctMap[r.studentId]) pctMap[r.studentId] = { present: 0, total: 0, pct: 0 };
        pctMap[r.studentId].total += 1;
        if (r.status === "PRESENT" || r.status === "LATE") pctMap[r.studentId].present += 1;
      }
      for (const id of Object.keys(pctMap)) {
        const s = pctMap[id];
        s.pct = s.total > 0 ? Math.round((s.present / s.total) * 100) : 100;
      }

      return {
        date: targetDate.toISOString().slice(0, 10),
        sections,
        students: enrollments.map((e) => ({
          studentId: e.studentId,
          studentNumber: e.student.studentNumber,
          name: e.student.name,
          nameBn: e.student.nameBn,
          rollNo: e.rollNo,
          classLevelName: e.classLevel.nameBn,
          sectionId: e.sectionId,
          sectionName: e.section?.name ?? "—",
          guardianPhone: e.student.guardianPhone,
          todayStatus: studentRecords.find((r) => r.studentId === e.studentId)?.status ?? null,
          attendancePct: pctMap[e.studentId]?.pct ?? 100,
        })),
        employees: employees.map((emp) => ({
          employeeId: emp.id,
          code: emp.employeeCode,
          name: emp.name,
          nameBn: emp.nameBn,
          designation: emp.designation,
          category: emp.category,
          todayStatus: staffRecords.find((r) => r.employeeId === emp.id)?.status ?? null,
        })),
      };
    });

    return apiOk(data);
  } catch (err) {
    return handleRouteError(err);
  }
}

const markSchema = z.object({
  date: z.string(),
  mode: z.enum(["STUDENT", "STAFF"]),
  method: z.enum(["MANUAL", "QR", "RFID", "BIOMETRIC"]).default("MANUAL"),
  notifyAbsent: z.boolean().default(true),
  entries: z.array(
    z.object({
      targetId: z.string().uuid(),
      sectionId: z.string().uuid().optional().nullable(),
      status: z.enum(["PRESENT", "ABSENT", "LATE", "LEAVE", "EXCUSED"]),
    })
  ),
});

export async function POST(req: Request) {
  try {
    const auth = await requireApiAuth("attendance.mark");
    if (auth.error) return auth.error;
    const { tenantId, userId, name, tenantNameBn } = auth.session;

    const parsed = markSchema.parse(await req.json());
    const dateObj = new Date(parsed.date);
    dateObj.setUTCHours(0, 0, 0, 0);

    const summary = await withTenant(tenantId, async (tx) => {
      let saved = 0;
      let queuedSms = 0;

      for (const entry of parsed.entries) {
        if (parsed.mode === "STUDENT") {
          const existing = await tx.attendanceRecord.findFirst({
            where: { tenantId, date: dateObj, studentId: entry.targetId },
          });
          if (existing) {
            await tx.attendanceRecord.update({
              where: { id: existing.id },
              data: { status: entry.status, method: parsed.method, markedBy: name },
            });
          } else {
            await tx.attendanceRecord.create({
              data: {
                tenantId,
                date: dateObj,
                studentId: entry.targetId,
                sectionId: entry.sectionId ?? null,
                status: entry.status,
                method: parsed.method,
                markedBy: name,
              },
            });
          }
          saved++;

          if (parsed.notifyAbsent && entry.status === "ABSENT") {
            const st = await tx.student.findUnique({ where: { id: entry.targetId } });
            if (st) {
              await tx.notificationQueue.create({
                data: {
                  tenantId,
                  channel: "SMS",
                  recipient: st.guardianPhone,
                  message: `সম্মানিত অভিভাবক, আপনার সন্তান ${st.nameBn} (${parsed.date}) আজ বিদ্যালয়ে অনুপস্থিত ছিল। - ${tenantNameBn || "EduNexa"}`,
                  status: "QUEUED",
                },
              });
              queuedSms++;
            }
          }
        } else {
          const existing = await tx.attendanceRecord.findFirst({
            where: { tenantId, date: dateObj, employeeId: entry.targetId },
          });
          if (existing) {
            await tx.attendanceRecord.update({
              where: { id: existing.id },
              data: { status: entry.status, method: parsed.method, markedBy: name },
            });
          } else {
            await tx.attendanceRecord.create({
              data: {
                tenantId,
                date: dateObj,
                employeeId: entry.targetId,
                status: entry.status,
                method: parsed.method,
                markedBy: name,
              },
            });
          }
          saved++;
        }
      }

      return { saved, queuedSms };
    });

    await logAudit({
      tenantId,
      actorId: userId,
      action: "ATTENDANCE_BULK_MARKED",
      entityType: "ATTENDANCE",
      details: { mode: parsed.mode, date: parsed.date, ...summary },
    });

    return apiOk(summary, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
