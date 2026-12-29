import { z } from "zod";
import { withTenant } from "@/lib/db";
import { apiOk, apiError, requireApiAuth, handleRouteError, logAudit } from "@/lib/api";
import { calculateBDGrade, calculateOverallGPA } from "@/lib/utils";

export async function GET(req: Request) {
  try {
    const auth = await requireApiAuth("exams.read");
    if (auth.error) return auth.error;
    const { tenantId } = auth.session;

    const examId = new URL(req.url).searchParams.get("examId") || undefined;

    const data = await withTenant(tenantId, async (tx) => {
      const [exams, classes, subjects, years] = await Promise.all([
        tx.exam.findMany({
          where: { tenantId },
          include: {
            classLevel: true,
            academicYear: true,
            subjects: { include: { subject: true } },
            _count: { select: { results: true } },
          },
          orderBy: { startDate: "desc" },
        }),
        tx.classLevel.findMany({ where: { tenantId }, orderBy: { sortOrder: "asc" } }),
        tx.subject.findMany({ where: { tenantId }, orderBy: { name: "asc" } }),
        tx.academicYear.findMany({ where: { tenantId }, orderBy: { startDate: "desc" } }),
      ]);

      const activeExamId = examId ?? exams[0]?.id;
      let detail = null;

      if (activeExamId) {
        const exam = await tx.exam.findFirst({
          where: { id: activeExamId, tenantId },
          include: {
            classLevel: true,
            academicYear: true,
            subjects: { include: { subject: true } },
          },
        });
        if (exam) {
          const [enrollments, marks, results] = await Promise.all([
            tx.enrollment.findMany({
              where: { tenantId, classLevelId: exam.classLevelId, isActive: true },
              include: { student: true, section: true },
              orderBy: { rollNo: "asc" },
            }),
            tx.mark.findMany({
              where: { tenantId, examSubject: { examId: exam.id } },
            }),
            tx.examResult.findMany({
              where: { tenantId, examId: exam.id },
              include: {
                student: {
                  include: { enrollments: { where: { isActive: true }, include: { section: true }, take: 1 } },
                },
              },
              orderBy: [{ resultStatus: "desc" }, { gpa: "desc" }, { totalMarks: "desc" }],
            }),
          ]);
          detail = { exam, students: enrollments, marks, results };
        }
      }

      return { exams, classes, subjects, years, detail };
    });

    return apiOk(data);
  } catch (err) {
    return handleRouteError(err);
  }
}

const examActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_exam"),
    name: z.string().min(2),
    nameBn: z.string().min(2),
    classLevelId: z.string().uuid(),
    type: z.enum(["CLASS_TEST", "WEEKLY", "MONTHLY", "HALF_YEARLY", "ANNUAL", "MODEL_TEST", "PRE_TEST", "TEST_EXAM", "BOARD", "DAKHIL", "ALIM", "SEMESTER"]).default("HALF_YEARLY"),
    startDate: z.string(),
    endDate: z.string(),
    subjectIds: z.array(z.string().uuid()).min(1),
  }),
  z.object({
    action: z.literal("save_marks"),
    examId: z.string().uuid(),
    examSubjectId: z.string().uuid(),
    marks: z.array(
      z.object({
        studentId: z.string().uuid(),
        written: z.coerce.number().min(0).max(100),
        mcq: z.coerce.number().min(0).max(100).default(0),
        practical: z.coerce.number().min(0).max(100).default(0),
      })
    ),
  }),
  z.object({
    action: z.literal("publish_results"),
    examId: z.string().uuid(),
    isPublished: z.boolean().default(true),
  }),
]);

export async function POST(req: Request) {
  try {
    const auth = await requireApiAuth("exams.marks.enter");
    if (auth.error) return auth.error;
    const { tenantId, userId } = auth.session;

    const parsed = examActionSchema.parse(await req.json());

    const result = await withTenant(tenantId, async (tx) => {
      if (parsed.action === "create_exam") {
        const year = await tx.academicYear.findFirst({ where: { tenantId, isCurrent: true } });
        if (!year) throw new Error("NO_YEAR");
        const exam = await tx.exam.create({
          data: {
            tenantId,
            academicYearId: year.id,
            classLevelId: parsed.classLevelId,
            name: parsed.name,
            nameBn: parsed.nameBn,
            type: parsed.type,
            startDate: new Date(parsed.startDate),
            endDate: new Date(parsed.endDate),
            isPublished: false,
          },
        });
        for (const subId of parsed.subjectIds) {
          const sub = await tx.subject.findUnique({ where: { id: subId } });
          await tx.examSubject.create({
            data: {
              tenantId,
              examId: exam.id,
              subjectId: subId,
              writtenMax: 70,
              mcqMax: 30,
              fullMarks: sub?.fullMarks ?? 100,
              passMarks: sub?.passMarks ?? 33,
              isOptional: sub?.isOptional ?? false,
            },
          });
        }
        return exam;
      }

      if (parsed.action === "save_marks") {
        const examSubject = await tx.examSubject.findFirst({ where: { id: parsed.examSubjectId, tenantId } });
        if (!examSubject) throw new Error("NOT_FOUND");

        for (const m of parsed.marks) {
          const total = Math.min(examSubject.fullMarks, m.written + m.mcq + m.practical);
          const grade = calculateBDGrade(total, examSubject.fullMarks);
          await tx.mark.upsert({
            where: {
              tenantId_examSubjectId_studentId: {
                tenantId,
                examSubjectId: parsed.examSubjectId,
                studentId: m.studentId,
              },
            },
            update: {
              written: m.written,
              mcq: m.mcq,
              practical: m.practical,
              total,
              gradeLetter: grade.letter,
              gradePoint: grade.point,
            },
            create: {
              tenantId,
              examSubjectId: parsed.examSubjectId,
              studentId: m.studentId,
              written: m.written,
              mcq: m.mcq,
              practical: m.practical,
              total,
              gradeLetter: grade.letter,
              gradePoint: grade.point,
            },
          });
        }

        // Recalculate overall BD GPA 5.0 & Merit List for the exam
        await recalculateExamResults(tx, tenantId, parsed.examId);
        return { updatedMarks: parsed.marks.length };
      }

      if (parsed.action === "publish_results") {
        await recalculateExamResults(tx, tenantId, parsed.examId);
        return tx.exam.update({
          where: { id: parsed.examId },
          data: { isPublished: parsed.isPublished },
        });
      }

      return null;
    });

    await logAudit({
      tenantId,
      actorId: userId,
      action: `EXAM_${parsed.action.toUpperCase()}`,
      entityType: "EXAM",
    });

    return apiOk(result, 200);
  } catch (err) {
    if (err instanceof Error && err.message === "NOT_FOUND") {
      return apiError("NOT_FOUND", "Exam subject not found", 404);
    }
    return handleRouteError(err);
  }
}

async function recalculateExamResults(
  tx: Parameters<Parameters<typeof withTenant>[1]>[0],
  tenantId: string,
  examId: string
) {
  const exam = await tx.exam.findFirst({
    where: { id: examId, tenantId },
    include: { subjects: true },
  });
  if (!exam) return;

  const enrollments = await tx.enrollment.findMany({
    where: { tenantId, classLevelId: exam.classLevelId, isActive: true },
  });
  const marks = await tx.mark.findMany({
    where: { tenantId, examSubject: { examId } },
  });

  const rows: Array<{
    studentId: string;
    totalMarks: number;
    fullMarks: number;
    gpa: number;
    letter: string;
    status: "PASS" | "FAIL";
    failedCount: number;
  }> = [];

  for (const en of enrollments) {
    const stuMarks = marks.filter((m) => m.studentId === en.studentId);
    if (stuMarks.length === 0) continue;

    const subjectItems = exam.subjects
      .map((es) => {
        const mk = stuMarks.find((m) => m.examSubjectId === es.id);
        if (!mk) return null;
        return { obtained: Number(mk.total), fullMarks: es.fullMarks, isOptional: es.isOptional };
      })
      .filter((x): x is { obtained: number; fullMarks: number; isOptional: boolean } => x !== null);

    const totalMarks = subjectItems.reduce((s, x) => s + x.obtained, 0);
    const fullMarks = subjectItems.reduce((s, x) => s + x.fullMarks, 0);
    const gpaRes = calculateOverallGPA(subjectItems);

    rows.push({
      studentId: en.studentId,
      totalMarks,
      fullMarks,
      gpa: gpaRes.gpa,
      letter: gpaRes.letter,
      status: gpaRes.status,
      failedCount: gpaRes.failedCount,
    });
  }

  rows.sort(
    (a, b) =>
      (b.status === "PASS" ? 1 : 0) - (a.status === "PASS" ? 1 : 0) ||
      b.gpa - a.gpa ||
      b.totalMarks - a.totalMarks
  );

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    await tx.examResult.upsert({
      where: { tenantId_examId_studentId: { tenantId, examId, studentId: r.studentId } },
      update: {
        totalMarks: r.totalMarks,
        fullMarks: r.fullMarks,
        gpa: r.gpa,
        gradeLetter: r.letter,
        resultStatus: r.status,
        failedCount: r.failedCount,
        meritPosition: r.status === "PASS" ? i + 1 : null,
      },
      create: {
        tenantId,
        examId,
        studentId: r.studentId,
        totalMarks: r.totalMarks,
        fullMarks: r.fullMarks,
        gpa: r.gpa,
        gradeLetter: r.letter,
        resultStatus: r.status,
        failedCount: r.failedCount,
        meritPosition: r.status === "PASS" ? i + 1 : null,
      },
    });
  }
}
