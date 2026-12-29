"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Award, CheckCircle2, FileText, Plus, Printer, Save } from "lucide-react";
import { useApp } from "@/components/providers";
import { LoadingState, Modal, PageHeader, StatusBadge } from "@/components/ui";
import { localizeDigits } from "@/lib/utils";

interface ExamDetail {
  exam: {
    id: string;
    name: string;
    nameBn: string;
    isPublished: boolean;
    classLevel: { nameBn: string };
    subjects: Array<{ id: string; isOptional: boolean; fullMarks: number; subject: { nameBn: string; code: string } }>;
  };
  students: Array<{ studentId: string; rollNo: number; student: { id: string; name: string; nameBn: string; studentNumber: string } }>;
  marks: Array<{ examSubjectId: string; studentId: string; written: string; mcq: string; practical: string; total: string; gradeLetter: string; gradePoint: string }>;
  results: Array<{
    studentId: string;
    totalMarks: string;
    fullMarks: string;
    gpa: string;
    gradeLetter: string;
    resultStatus: string;
    meritPosition: number | null;
    failedCount: number;
    student: { name: string; nameBn: string; studentNumber: string };
  }>;
}

export default function ExamsPage() {
  const { lang, toast } = useApp();
  const [exams, setExams] = useState<Array<{ id: string; nameBn: string; isPublished: boolean; classLevel: { nameBn: string } }>>([]);
  const [classes, setClasses] = useState<Array<{ id: string; nameBn: string }>>([]);
  const [subjects, setSubjects] = useState<Array<{ id: string; nameBn: string }>>([]);
  const [detail, setDetail] = useState<ExamDetail | null>(null);
  const [activeExamId, setActiveExamId] = useState("");
  const [tab, setTab] = useState<"results" | "marks">("results");
  const [activeSubjectId, setActiveSubjectId] = useState("");
  const [markInputs, setMarkInputs] = useState<Record<string, { written: string; mcq: string; practical: string }>>({});
  const [marksheetStudentId, setMarksheetStudentId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [examForm, setExamForm] = useState({ name: "", nameBn: "", classLevelId: "", startDate: "2026-12-01", endDate: "2026-12-15", subjectIds: [] as string[] });
  const [loading, setLoading] = useState(true);

  const load = useCallback((id?: string) => {
    setLoading(true);
    const qs = id ? `?examId=${id}` : "";
    fetch(`/api/v1/exams${qs}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.data) {
          setExams(j.data.exams);
          setClasses(j.data.classes);
          setSubjects(j.data.subjects);
          setDetail(j.data.detail);
          if (j.data.detail?.exam?.id) setActiveExamId(j.data.detail.exam.id);
          const firstSub = j.data.detail?.exam?.subjects?.[0]?.id;
          if (firstSub) setActiveSubjectId((prev) => prev || firstSub);
          if (j.data.classes[0]) setExamForm((f) => ({ ...f, classLevelId: f.classLevelId || j.data.classes[0].id }));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!detail || !activeSubjectId) return;
    const next: Record<string, { written: string; mcq: string; practical: string }> = {};
    for (const en of detail.students) {
      const m = detail.marks.find((x) => x.studentId === en.studentId && x.examSubjectId === activeSubjectId);
      next[en.studentId] = {
        written: m ? String(Number(m.written)) : "0",
        mcq: m ? String(Number(m.mcq)) : "0",
        practical: m ? String(Number(m.practical)) : "0",
      };
    }
    setMarkInputs(next);
  }, [detail, activeSubjectId]);

  const saveMarks = async () => {
    if (!detail || !activeSubjectId) return;
    const payload = detail.students.map((en) => ({
      studentId: en.studentId,
      written: Number(markInputs[en.studentId]?.written || 0),
      mcq: Number(markInputs[en.studentId]?.mcq || 0),
      practical: Number(markInputs[en.studentId]?.practical || 0),
    }));
    const res = await fetch("/api/v1/exams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "save_marks", examId: detail.exam.id, examSubjectId: activeSubjectId, marks: payload }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error?.message || "ব্যর্থ হয়েছে", "error");
      return;
    }
    toast("নম্বর সংরক্ষিত ও BD GPA ৫.০ পুনর্গণনা সম্পন্ন!");
    load(detail.exam.id);
  };

  const publishResults = async () => {
    if (!detail) return;
    await fetch("/api/v1/exams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "publish_results", examId: detail.exam.id, isPublished: true }),
    });
    toast("ফলাফল সফলভাবে প্রকাশিত হয়েছে!");
    load(detail.exam.id);
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (examForm.subjectIds.length === 0) {
      toast("অন্তত ১টি বিষয় নির্বাচন করুন", "error");
      return;
    }
    const res = await fetch("/api/v1/exams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create_exam", ...examForm }),
    });
    if (!res.ok) {
      toast("পরীক্ষা তৈরি হয়নি", "error");
      return;
    }
    toast("নতুন পরীক্ষা তৈরি হয়েছে!");
    setCreateOpen(false);
    load();
  };

  if (loading) return <LoadingState />;

  const msResult = detail?.results.find((r) => r.studentId === marksheetStudentId);

  return (
    <div className="space-y-5">
      <PageHeader
        title={lang === "bn" ? "পরীক্ষা ও ফলাফল — BD GPA ৫.০ (Module 07)" : "Examination & Results"}
        subtitle={lang === "bn" ? "৪র্থ বিষয় বোনাসসহ অটো GPA গণনা, মেধাতালিকা, ট্যাবুলেশন ও প্রিন্টেবল ডিজিটাল মার্কশিট" : "Auto Bangladesh GPA 5.0 with optional bonus, merit list & digital marksheets"}
        actions={
          <>
            <button onClick={() => setCreateOpen(true)} className="edu-btn-ghost px-3.5 py-2 text-xs inline-flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-[#0b6e4f]" /> নতুন পরীক্ষা
            </button>
            {detail && (
              <button onClick={publishResults} className="edu-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                {detail.exam.isPublished ? "ফলাফল পুনঃপ্রকাশ" : "ফলাফল প্রকাশ করুন"}
              </button>
            )}
          </>
        }
      />

      {/* Exam Selector & Tabs */}
      <div className="edu-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            className="edu-input sm:w-72"
            value={activeExamId}
            onChange={(e) => load(e.target.value)}
          >
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.nameBn} — {ex.classLevel.nameBn}
              </option>
            ))}
          </select>
          {detail && <StatusBadge status={detail.exam.isPublished ? "APPROVED" : "DRAFT"} label={detail.exam.isPublished ? "প্রকাশিত" : "খসড়া"} />}
        </div>
        <div className="inline-flex rounded-xl bg-[#f1f5f3] p-1">
          <button onClick={() => setTab("results")} className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${tab === "results" ? "bg-[#0b6e4f] text-white" : "text-[#4a5e56]"}`}>
            <Award className="mr-1 inline h-3.5 w-3.5" /> মেধাতালিকা ও মার্কশিট
          </button>
          <button onClick={() => setTab("marks")} className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${tab === "marks" ? "bg-[#0b6e4f] text-white" : "text-[#4a5e56]"}`}>
            নম্বর এন্ট্রি
          </button>
        </div>
      </div>

      {!detail ? (
        <div className="edu-card p-10 text-center text-sm text-[#6e827a]">কোনো পরীক্ষা পাওয়া যায়নি। নতুন পরীক্ষা তৈরি করুন।</div>
      ) : tab === "results" ? (
        <div className="edu-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="edu-table w-full">
              <thead>
                <tr>
                  <th>মেধাক্রম</th>
                  <th>শিক্ষার্থী</th>
                  <th>মোট নম্বর</th>
                  <th>GPA</th>
                  <th>গ্রেড</th>
                  <th>ফলাফল</th>
                  <th>মার্কশিট</th>
                </tr>
              </thead>
              <tbody>
                {detail.results.map((r) => (
                  <tr key={r.studentId}>
                    <td className="font-extrabold text-[#064230]">
                      {r.meritPosition ? `#${localizeDigits(r.meritPosition, lang)}` : "—"}
                    </td>
                    <td>
                      <p className="font-bold">{r.student.nameBn}</p>
                      <p className="text-xs text-[#6e827a]">{r.student.studentNumber}</p>
                    </td>
                    <td className="font-bold">
                      {localizeDigits(Number(r.totalMarks), lang)} / {localizeDigits(Number(r.fullMarks), lang)}
                    </td>
                    <td className="text-base font-extrabold text-[#0b6e4f]">{Number(r.gpa).toFixed(2)}</td>
                    <td><span className="rounded bg-[#e6f4ef] px-2 py-0.5 text-xs font-bold text-[#064230]">{r.gradeLetter}</span></td>
                    <td><StatusBadge status={r.resultStatus} label={r.resultStatus === "PASS" ? "উত্তীর্ণ" : `অকৃতকার্য (${r.failedCount})`} /></td>
                    <td>
                      <button
                        onClick={() => setMarksheetStudentId(r.studentId)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#fef3c7] px-2.5 py-1 text-xs font-bold text-amber-950 hover:bg-amber-300"
                      >
                        <FileText className="h-3.5 w-3.5" /> মার্কশিট
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="edu-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select className="edu-input sm:w-72" value={activeSubjectId} onChange={(e) => setActiveSubjectId(e.target.value)}>
              {detail.exam.subjects.map((es) => (
                <option key={es.id} value={es.id}>
                  {es.subject.nameBn} {es.isOptional ? "(৪র্থ)" : ""} — পূর্ণমান {es.fullMarks}
                </option>
              ))}
            </select>
            <button onClick={saveMarks} className="edu-btn-primary px-5 py-2 text-xs inline-flex items-center gap-1.5">
              <Save className="h-4 w-4" /> নম্বর সেভ ও GPA গণনা করুন
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="edu-table w-full">
              <thead>
                <tr><th>রোল</th><th>শিক্ষার্থী</th><th>লিখিত (CQ)</th><th>বহুনির্বাচনী (MCQ)</th><th>ব্যবহারিক</th><th>মোট</th></tr>
              </thead>
              <tbody>
                {detail.students.map((en) => {
                  const v = markInputs[en.studentId] ?? { written: "0", mcq: "0", practical: "0" };
                  const sum = Number(v.written || 0) + Number(v.mcq || 0) + Number(v.practical || 0);
                  return (
                    <tr key={en.studentId}>
                      <td className="font-bold">{localizeDigits(en.rollNo, lang)}</td>
                      <td><p className="font-bold">{en.student.nameBn}</p><p className="text-xs text-[#6e827a]">{en.student.studentNumber}</p></td>
                      <td><input type="number" className="edu-input w-24" value={v.written} onChange={(e) => setMarkInputs({ ...markInputs, [en.studentId]: { ...v, written: e.target.value } })} /></td>
                      <td><input type="number" className="edu-input w-24" value={v.mcq} onChange={(e) => setMarkInputs({ ...markInputs, [en.studentId]: { ...v, mcq: e.target.value } })} /></td>
                      <td><input type="number" className="edu-input w-24" value={v.practical} onChange={(e) => setMarkInputs({ ...markInputs, [en.studentId]: { ...v, practical: e.target.value } })} /></td>
                      <td className="font-extrabold text-[#0b6e4f]">{localizeDigits(sum, lang)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Printable Bilingual Digital Marksheet Modal */}
      <Modal
        open={Boolean(msResult)}
        onClose={() => setMarksheetStudentId(null)}
        title="ডিজিটাল মার্কশিট / একাডেমিক ট্রান্সক্রিপ্ট"
        maxWidth="max-w-2xl"
      >
        {msResult && detail && (
          <div className="space-y-4">
            <div className="print-card rounded-2xl border-2 border-[#064230] p-6 bg-white">
              <div className="border-b-2 border-[#064230] pb-4 text-center">
                <p className="text-xs font-bold uppercase tracking-widest text-[#0b6e4f]">EduNexa Academic Transcript</p>
                <h3 className="mt-1 text-xl font-extrabold text-[#064230]">{detail.exam.nameBn}</h3>
                <p className="text-xs text-[#5c7068]">{detail.exam.classLevel.nameBn} • {detail.exam.name}</p>
              </div>
              <div className="my-4 grid grid-cols-2 gap-2 rounded-xl bg-[#f4f7f5] p-3 text-xs sm:grid-cols-4">
                <div><span className="text-[#6e827a]">নাম:</span> <strong>{msResult.student.nameBn}</strong></div>
                <div><span className="text-[#6e827a]">আইডি:</span> <strong>{msResult.student.studentNumber}</strong></div>
                <div><span className="text-[#6e827a]">GPA:</span> <strong className="text-[#0b6e4f] text-sm">{Number(msResult.gpa).toFixed(2)}</strong></div>
                <div><span className="text-[#6e827a]">মেধাক্রম:</span> <strong>{msResult.meritPosition ? `#${localizeDigits(msResult.meritPosition, "bn")}` : "—"}</strong></div>
              </div>
              <table className="edu-table w-full border border-[#e2e9e5]">
                <thead>
                  <tr><th>বিষয়</th><th>লিখিত</th><th>MCQ</th><th>মোট</th><th>গ্রেড</th><th>পয়েন্ট</th></tr>
                </thead>
                <tbody>
                  {detail.exam.subjects.map((es) => {
                    const mk = detail.marks.find((m) => m.studentId === msResult.studentId && m.examSubjectId === es.id);
                    return (
                      <tr key={es.id}>
                        <td className="font-semibold">{es.subject.nameBn} {es.isOptional && <span className="text-[10px] text-amber-700">(৪র্থ)</span>}</td>
                        <td>{mk ? localizeDigits(Number(mk.written), "bn") : "—"}</td>
                        <td>{mk ? localizeDigits(Number(mk.mcq), "bn") : "—"}</td>
                        <td className="font-bold">{mk ? localizeDigits(Number(mk.total), "bn") : "—"}</td>
                        <td className="font-bold text-[#064230]">{mk?.gradeLetter ?? "—"}</td>
                        <td>{mk ? Number(mk.gradePoint).toFixed(2) : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="mt-5 flex items-center justify-between text-xs text-[#4a5e56]">
                <div>মোট প্রাপ্ত নম্বর: <strong>{localizeDigits(Number(msResult.totalMarks), "bn")}</strong> / {localizeDigits(Number(msResult.fullMarks), "bn")}</div>
                <div>চূড়ান্ত ফলাফল: <strong className={msResult.resultStatus === "PASS" ? "text-emerald-700" : "text-red-700"}>{msResult.gradeLetter} ({Number(msResult.gpa).toFixed(2)})</strong></div>
              </div>
            </div>
            <button onClick={() => window.print()} className="edu-btn-primary w-full py-2.5 text-xs inline-flex items-center justify-center gap-2 no-print">
              <Printer className="h-4 w-4" /> মার্কশিট প্রিন্ট করুন
            </button>
          </div>
        )}
      </Modal>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="নতুন পরীক্ষা তৈরি করুন">
        <form onSubmit={handleCreateExam} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">পরীক্ষার নাম (বাংলা)</label><input required className="edu-input" value={examForm.nameBn} onChange={(e) => setExamForm({ ...examForm, nameBn: e.target.value })} placeholder="বার্ষিক পরীক্ষা ২০২৬" /></div>
            <div><label className="edu-label">Exam Name (EN)</label><input required className="edu-input" value={examForm.name} onChange={(e) => setExamForm({ ...examForm, name: e.target.value })} placeholder="Annual Exam 2026" /></div>
          </div>
          <div><label className="edu-label">শ্রেণি</label><select className="edu-input" value={examForm.classLevelId} onChange={(e) => setExamForm({ ...examForm, classLevelId: e.target.value })}>{classes.map((c) => <option key={c.id} value={c.id}>{c.nameBn}</option>)}</select></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">শুরুর তারিখ</label><input type="date" className="edu-input" value={examForm.startDate} onChange={(e) => setExamForm({ ...examForm, startDate: e.target.value })} /></div>
            <div><label className="edu-label">শেষ তারিখ</label><input type="date" className="edu-input" value={examForm.endDate} onChange={(e) => setExamForm({ ...examForm, endDate: e.target.value })} /></div>
          </div>
          <div>
            <label className="edu-label">বিষয় নির্বাচন করুন</label>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#e2e9e5] p-3">
              {subjects.map((sub) => (
                <label key={sub.id} className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={examForm.subjectIds.includes(sub.id)}
                    onChange={(e) => {
                      const next = e.target.checked ? [...examForm.subjectIds, sub.id] : examForm.subjectIds.filter((x) => x !== sub.id);
                      setExamForm({ ...examForm, subjectIds: next });
                    }}
                  />
                  {sub.nameBn}
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setCreateOpen(false)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button><button type="submit" className="edu-btn-primary px-5 py-2 text-xs">তৈরি করুন</button></div>
        </form>
      </Modal>
    </div>
  );
}
