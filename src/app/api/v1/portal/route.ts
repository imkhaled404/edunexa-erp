import { withTenant } from "@/lib/db";
import { apiOk, requireApiAuth, handleRouteError } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const auth = await requireApiAuth();
    if (auth.error) return auth.error;
    const { tenantId, userId, role } = auth.session;
    const type = new URL(req.url).searchParams.get("type") || "parent";

    const data = await withTenant(tenantId, async (tx) => {
      const notices = await tx.notice.findMany({
        where: { tenantId },
        orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }],
        take: 5,
      });

      if (type === "parent") {
        // Show linked children for real Guardian, or first 2 demo children for Admin preview
        const guardian = await tx.guardian.findFirst({
          where: { tenantId, userId },
          include: { links: { select: { studentId: true } } },
        });
        const childIds = guardian?.links.map((l) => l.studentId) ?? [];
        const students = await tx.student.findMany({
          where: {
            tenantId,
            ...(childIds.length > 0 ? { id: { in: childIds } } : { status: "ACTIVE" }),
          },
          include: {
            enrollments: { where: { isActive: true }, include: { classLevel: true, section: true }, take: 1 },
            attendances: { orderBy: { date: "desc" }, take: 10 },
            examResults: { include: { exam: true }, orderBy: { createdAt: "desc" }, take: 3 },
            invoices: { orderBy: { createdAt: "desc" }, take: 5 },
          },
          take: childIds.length > 0 ? 10 : 2,
        });
        const homeworks = await tx.homework.findMany({
          where: { tenantId },
          include: { subject: true, classLevel: true },
          orderBy: { dueDate: "asc" },
          take: 5,
        });
        return { students, homeworks, notices };
      }

      if (type === "student") {
        const student =
          (await tx.student.findFirst({
            where: { tenantId, userId },
            include: {
              enrollments: { where: { isActive: true }, include: { classLevel: true, section: true }, take: 1 },
              attendances: { orderBy: { date: "desc" }, take: 15 },
              examResults: { include: { exam: true }, orderBy: { createdAt: "desc" }, take: 3 },
              invoices: { orderBy: { createdAt: "desc" }, take: 5 },
            },
          })) ??
          (await tx.student.findFirst({
            where: { tenantId, status: "ACTIVE" },
            include: {
              enrollments: { where: { isActive: true }, include: { classLevel: true, section: true }, take: 1 },
              attendances: { orderBy: { date: "desc" }, take: 15 },
              examResults: { include: { exam: true }, orderBy: { createdAt: "desc" }, take: 3 },
              invoices: { orderBy: { createdAt: "desc" }, take: 5 },
            },
          }));
        const sectionId = student?.enrollments[0]?.sectionId;
        const [routines, homeworks] = await Promise.all([
          sectionId
            ? tx.routineEntry.findMany({
                where: { tenantId, sectionId },
                include: { subject: true, teacher: true },
                orderBy: [{ dayOfWeek: "asc" }, { periodNo: "asc" }],
              })
            : Promise.resolve([]),
          tx.homework.findMany({
            where: { tenantId },
            include: { subject: true, classLevel: true },
            orderBy: { dueDate: "asc" },
            take: 6,
          }),
        ]);
        return { student, routines, homeworks, notices, role };
      }

      // Teacher portal
      const teacher =
        (await tx.employee.findFirst({ where: { tenantId, userId } })) ??
        (await tx.employee.findFirst({ where: { tenantId, category: "TEACHER" } }));
      const [assignments, routines, homeworks] = await Promise.all([
        teacher
          ? tx.classSubject.findMany({
              where: { tenantId, teacherId: teacher.id },
              include: { classLevel: true, subject: true },
            })
          : Promise.resolve([]),
        teacher
          ? tx.routineEntry.findMany({
              where: { tenantId, teacherId: teacher.id },
              include: { section: { include: { classLevel: true } }, subject: true },
              orderBy: [{ dayOfWeek: "asc" }, { periodNo: "asc" }],
            })
          : Promise.resolve([]),
        tx.homework.findMany({
          where: { tenantId, ...(teacher ? { teacherId: teacher.id } : {}) },
          include: { classLevel: true, subject: true },
          orderBy: { dueDate: "asc" },
          take: 6,
        }),
      ]);
      return { teacher, assignments, routines, homeworks, notices };
    });

    return apiOk(data);
  } catch (err) {
    return handleRouteError(err);
  }
}
