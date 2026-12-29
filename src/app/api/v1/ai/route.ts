import { z } from "zod";
import { withTenant } from "@/lib/db";
import { apiOk, requireApiAuth, handleRouteError, logAudit } from "@/lib/api";
import { formatBDT, toBanglaDigits } from "@/lib/utils";

const aiRequestSchema = z.object({
  mode: z.enum(["CHAT", "AT_RISK", "QUESTION_GEN", "NOTICE_DRAFT", "LESSON_PLAN"]),
  prompt: z.string().min(2).max(1000).optional(),
  subject: z.string().optional(),
  className: z.string().optional(),
  topic: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const auth = await requireApiAuth();
    if (auth.error) return auth.error;
    const { tenantId, userId, tenantNameBn } = auth.session;
    const parsed = aiRequestSchema.parse(await req.json());

    const liveContext = await withTenant(tenantId, async (tx) => {
      const [students, invoices, attendances, results, pendingAdmissions] = await Promise.all([
        tx.student.findMany({
          where: { tenantId, status: "ACTIVE" },
          include: {
            enrollments: { where: { isActive: true }, include: { classLevel: true, section: true }, take: 1 },
          },
        }),
        tx.invoice.findMany({ where: { tenantId } }),
        tx.attendanceRecord.findMany({ where: { tenantId, studentId: { not: null } } }),
        tx.examResult.findMany({ where: { tenantId }, include: { exam: true } }),
        tx.admissionApplication.count({ where: { tenantId, status: { in: ["APPLIED", "VERIFIED"] } } }),
      ]);

      // Compute At-Risk Students directly from live DB signals (Low Attendance < 75% OR Failed Exam)
      const atRisk = students
        .map((st) => {
          const recs = attendances.filter((a) => a.studentId === st.id);
          const present = recs.filter((a) => a.status === "PRESENT" || a.status === "LATE").length;
          const attPct = recs.length > 0 ? Math.round((present / recs.length) * 100) : 100;
          const failedRes = results.find((r) => r.studentId === st.id && r.resultStatus === "FAIL");
          const due = invoices.filter((i) => i.studentId === st.id).reduce((s, i) => s + Number(i.dueAmount), 0);

          const reasons: string[] = [];
          let riskScore = 0;
          if (attPct < 75) {
            reasons.push(`কম উপস্থিতি (${toBanglaDigits(attPct)}%)`);
            riskScore += 50;
          }
          if (failedRes) {
            reasons.push(`পরীক্ষায় অকৃতকার্য (${toBanglaDigits(failedRes.failedCount)}টি বিষয়)`);
            riskScore += 55;
          }
          if (due >= 2000) {
            reasons.push(`বকেয়া ফি (${formatBDT(due, "bn")})`);
            riskScore += 20;
          }

          return {
            studentId: st.id,
            studentNumber: st.studentNumber,
            nameBn: st.nameBn,
            className: st.enrollments[0]?.classLevel?.nameBn ?? "—",
            attPct,
            due,
            riskScore,
            reasons,
          };
        })
        .filter((r) => r.riskScore >= 40)
        .sort((a, b) => b.riskScore - a.riskScore);

      const totalDue = invoices.reduce((s, i) => s + Number(i.dueAmount), 0);
      const totalCollected = invoices.reduce((s, i) => s + Number(i.paidAmount), 0);
      const presentTotal = attendances.filter((a) => a.status === "PRESENT" || a.status === "LATE").length;
      const overallAttPct = attendances.length > 0 ? Math.round((presentTotal / attendances.length) * 100) : 100;

      return {
        studentCount: students.length,
        totalDue,
        totalCollected,
        overallAttPct,
        pendingAdmissions,
        atRisk,
        passCount: results.filter((r) => r.resultStatus === "PASS").length,
        failCount: results.filter((r) => r.resultStatus === "FAIL").length,
      };
    });

    await logAudit({
      tenantId,
      actorId: userId,
      action: `AI_${parsed.mode}`,
      entityType: "AI_ASSISTANT",
      details: { note: "Read-only advisory response; human approval required for any record changes." },
    });

    if (parsed.mode === "AT_RISK") {
      return apiOk({
        mode: "AT_RISK",
        advisoryOnly: true,
        atRisk: liveContext.atRisk,
        summary:
          liveContext.atRisk.length > 0
            ? `লাইভ ডাটাবেস বিশ্লেষণে ${toBanglaDigits(liveContext.atRisk.length)} জন শিক্ষার্থীকে উচ্চ/মাঝারি ঝুঁকিপূর্ণ হিসেবে শনাক্ত করা হয়েছে। অনুগ্রহ করে শ্রেণি শিক্ষক ও অভিভাবকের সাথে পরামর্শ করুন।`
            : "বর্তমানে কোনো শিক্ষার্থী উচ্চ ঝুঁকিতে নেই।",
      });
    }

    if (parsed.mode === "NOTICE_DRAFT") {
      const topic = parsed.topic || parsed.prompt || "মাসিক অভিভাবক সমাবেশ";
      return apiOk({
        mode: "NOTICE_DRAFT",
        advisoryOnly: true,
        content: `বিজ্ঞপ্তি\nবিষয়: ${topic}\n\nসম্মানিত অভিভাবক ও প্রিয় শিক্ষার্থীবৃন্দ,\n${tenantNameBn || "আমাদের প্রতিষ্ঠান"}-এর পক্ষ থেকে জানানো যাচ্ছে যে, "${topic}" সংক্রান্ত কার্যক্রম নির্ধারিত সময়সূচি অনুযায়ী অনুষ্ঠিত হবে। সকল সংশ্লিষ্ট শিক্ষার্থী ও অভিভাবকদের যথাসময়ে উপস্থিত থাকার জন্য বিশেষভাবে অনুরোধ করা হলো।\n\nবিনীত,\nঅধ্যক্ষ / প্রধান শিক্ষক\n${tenantNameBn || "EduNexa Institution"}\n\n(AI খসড়া — প্রকাশের আগে অনুগ্রহ করে যাচাই করুন)`,
      });
    }

    if (parsed.mode === "QUESTION_GEN") {
      const cls = parsed.className || "নবম শ্রেণি";
      const sub = parsed.subject || "সাধারণ গণিত";
      const topic = parsed.topic || "বীজগাণিতিক রাশি";
      return apiOk({
        mode: "QUESTION_GEN",
        advisoryOnly: true,
        content: `📚 ${cls} — ${sub} (${topic})\nমডেল MCQ প্রশ্নপত্র (AI খসড়া)\n\n১. "${topic}"-এর মূল সূত্রগুলোর মধ্যে কোনটি সঠিক?\n   ক) (a+b)² = a² + 2ab + b²  ✓\n   খ) (a+b)² = a² - 2ab + b²\n   গ) (a-b)² = a² + b²\n   ঘ) a² - b² = (a-b)²\n\n২. যদি a + b = 5 এবং ab = 6 হয়, তবে a² + b² এর মান কত?\n   ক) 11   খ) 13  ✓   গ) 19   ঘ) 25\n\n৩. কোনটি সঠিক উৎপাদক বিশ্লেষণ?\n   ক) x² - 9 = (x+3)(x-3)  ✓\n   খ) x² - 9 = (x-3)²\n   গ) x² + 9 = (x+3)²\n   ঘ) x² - 4 = (x+4)(x-1)\n\nসৃজনশীল (CQ) প্রশ্ন:\nক) প্রদত্ত রাশিটির মান নির্ণয় কর। (২)\nখ) সূত্র প্রয়োগ করে প্রমাণ কর। (৪)\nগ) বাস্তব সমস্যার সমাধানে রাশিটি ব্যবহার কর। (৪)\n\n[দ্রষ্টব্য: চূড়ান্ত পরীক্ষায় ব্যবহারের পূর্বে বিষয় শিক্ষকের অনুমোদন আবশ্যক]`,
      });
    }

    if (parsed.mode === "LESSON_PLAN") {
      const cls = parsed.className || "নবম শ্রেণি";
      const sub = parsed.subject || "পদার্থবিজ্ঞান";
      const topic = parsed.topic || "নিউটনের গতিসূত্র";
      return apiOk({
        mode: "LESSON_PLAN",
        advisoryOnly: true,
        content: `📝 পাঠ পরিকল্পনা (Lesson Plan) — ${cls} | ${sub}\nটপিক: ${topic} | সময়: ৪৫ মিনিট\n\n• ০–৫ মিনিট (পূর্বজ্ঞান যাচাই): দৈনন্দিন জীবনের উদাহরণ দিয়ে শিক্ষার্থীদের আগ্রহ তৈরি।\n• ৫–২০ মিনিট (মূল আলোচনা): "${topic}"-এর সংজ্ঞা, সূত্র ও চিত্রসহ ব্যাখ্যা।\n• ২০–৩২ মিনিট (দলীয় কাজ): ৩টি দলে ভাগ করে ছোট সমস্যা সমাধান ও উপস্থাপন।\n• ৩২–৪০ মিনিট (মূল্যায়ন): ৩টি সংক্ষিপ্ত মৌখিক/বোর্ড প্রশ্ন।\n• ৪০–৪৫ মিনিট (বাড়ির কাজ): অনুশীলনীর ২টি সৃজনশীল প্রশ্ন প্রদান।\n\n[শিক্ষক রিভিউ শেষে ক্লাসে প্রয়োগযোগ্য]`,
      });
    }

    // Default: Natural Language Live Data Query
    const q = (parsed.prompt || "").toLowerCase();
    let answer = "";
    if (q.includes("বকেয়া") || q.includes("due") || q.includes("fee") || q.includes("ফি")) {
      answer = `বর্তমানে মোট আদায়কৃত ফি ${formatBDT(liveContext.totalCollected, "bn")} এবং মোট বকেয়া ফি ${formatBDT(liveContext.totalDue, "bn")}।`;
    } else if (q.includes("হাজিরা") || q.includes("উপস্থিত") || q.includes("attend")) {
      answer = `সামগ্রিক উপস্থিতির হার ${toBanglaDigits(liveContext.overallAttPct)}%। মোট সক্রিয় শিক্ষার্থী ${toBanglaDigits(liveContext.studentCount)} জন।`;
    } else if (q.includes("ফলাফল") || q.includes("exam") || q.includes("gpa") || q.includes("পরীক্ষা") || q.includes("ঝুঁকি")) {
      answer = `সর্বশেষ পরীক্ষায় উত্তীর্ণ ${toBanglaDigits(liveContext.passCount)} জন, অকৃতকার্য ${toBanglaDigits(liveContext.failCount)} জন এবং AI বিশ্লেষণে ${toBanglaDigits(liveContext.atRisk.length)} জন শিক্ষার্থী ঝুঁকিপূর্ণ তালিকায় রয়েছে।`;
    } else {
      answer = `📊 **${tenantNameBn || "EduNexa"} — লাইভ সারসংক্ষেপ:**\n• সক্রিয় শিক্ষার্থী: ${toBanglaDigits(liveContext.studentCount)} জন\n• গড় উপস্থিতির হার: ${toBanglaDigits(liveContext.overallAttPct)}%\n• মোট ফি আদায়: ${formatBDT(liveContext.totalCollected, "bn")}\n• মোট বকেয়া ফি: ${formatBDT(liveContext.totalDue, "bn")}\n• অপেক্ষমাণ ভর্তি আবেদন: ${toBanglaDigits(liveContext.pendingAdmissions)}টি\n• ঝুঁকিপূর্ণ শিক্ষার্থী সতর্কতা: ${toBanglaDigits(liveContext.atRisk.length)} জন\n\n(নিরাপত্তা নীতি: AI স্বয়ংক্রিয়ভাবে কোনো ফলাফল বা আর্থিক হিসাব পরিবর্তন করে না—সব সিদ্ধান্ত মানব অনুমোদন সাপেক্ষে।)`;
    }

    return apiOk({
      mode: "CHAT",
      advisoryOnly: true,
      content: answer,
      snapshot: liveContext,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
