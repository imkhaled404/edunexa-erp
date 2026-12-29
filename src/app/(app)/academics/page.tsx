"use client";

import React, { useEffect, useState, useCallback } from "react";
import { BookMarked, Layers, Plus, Sparkles } from "lucide-react";
import { useApp } from "@/components/providers";
import { LoadingState, Modal, PageHeader, StatusBadge } from "@/components/ui";
import { formatBDT, formatDateLocal, localizeDigits } from "@/lib/utils";

interface ClassLevel {
  id: string;
  code: string;
  name: string;
  nameBn: string;
  sector: string;
  monthlyFee: string;
  sections: Array<{ id: string; name: string; nameBn?: string; groupName: string; shift: string; roomNumber?: string; _count: { enrollments: number } }>;
  _count: { enrollments: number };
}

interface SubjectItem {
  id: string;
  code: string;
  name: string;
  nameBn: string;
  sector: string;
  isOptional: boolean;
  fullMarks: number;
}

interface HifzItem {
  id: string;
  department: string;
  paraNumber: number;
  surahName: string;
  ayahRange?: string;
  sabaqStatus: string;
  tajweedNote?: string;
  assessedBy?: string;
  assessedAt: string;
  student: { id: string; name: string; nameBn: string; studentNumber: string };
}

export default function AcademicsPage() {
  const { lang, toast } = useApp();
  const [tab, setTab] = useState<"classes" | "subjects" | "madrasa">("classes");
  const [classes, setClasses] = useState<ClassLevel[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [hifzRecords, setHifzRecords] = useState<HifzItem[]>([]);
  const [students, setStudents] = useState<Array<{ id: string; name: string; nameBn: string; studentNumber: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [modalKind, setModalKind] = useState<"class" | "section" | "subject" | "hifz" | null>(null);

  const [clsForm, setClsForm] = useState({ code: "", name: "", nameBn: "", sector: "SCHOOL", monthlyFee: "1500", sortOrder: "5" });
  const [secForm, setSecForm] = useState({ classLevelId: "", name: "B", nameBn: "খ", groupName: "General", shift: "DAY", roomNumber: "" });
  const [subForm, setSubForm] = useState({ code: "", name: "", nameBn: "", sector: "SCHOOL", isOptional: false, fullMarks: "100" });
  const [hifzForm, setHifzForm] = useState({ studentId: "", department: "HIFZ", paraNumber: "1", surahName: "", ayahRange: "", sabaqStatus: "EXCELLENT", tajweedNote: "" });

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/v1/academics")
      .then((r) => r.json())
      .then((j) => {
        if (j.data) {
          setClasses(j.data.classes);
          setSubjects(j.data.subjects);
          setHifzRecords(j.data.hifzRecords);
          setStudents(j.data.students);
          if (j.data.classes[0]) setSecForm((f) => ({ ...f, classLevelId: f.classLevelId || j.data.classes[0].id }));
          if (j.data.students[0]) setHifzForm((f) => ({ ...f, studentId: f.studentId || j.data.students[0].id }));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const submitKind = async (e: React.FormEvent, payload: Record<string, unknown>) => {
    e.preventDefault();
    const res = await fetch("/api/v1/academics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error?.message || "ব্যর্থ হয়েছে", "error");
      return;
    }
    toast("সফলভাবে সংরক্ষিত হয়েছে!");
    setModalKind(null);
    load();
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title={lang === "bn" ? "একাডেমিক ও মাদ্রাসা কাঠামো (Module 04)" : "Dynamic Academic & Madrasa Structure"}
        subtitle={lang === "bn" ? "স্কুল, কলেজ ও মাদ্রাসা (এবতেদায়ী–কামিল, হিফজ/নাজেরা)—সম্পূর্ণ ডাইনামিক ও কনফিগারেবল" : "Non-hardcoded hierarchy for Schools, Colleges & Madrasas including Hifz tracker"}
        actions={
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setModalKind("class")} className="edu-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5">
              <Plus className="h-4 w-4" /> {lang === "bn" ? "নতুন শ্রেণি" : "Add Class"}
            </button>
            <button onClick={() => setModalKind("section")} className="edu-btn-ghost px-3.5 py-2 text-xs inline-flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-[#0b6e4f]" /> {lang === "bn" ? "নতুন শাখা" : "Add Section"}
            </button>
            <button onClick={() => setModalKind("hifz")} className="edu-btn-accent px-3.5 py-2 text-xs inline-flex items-center gap-1.5">
              <BookMarked className="h-4 w-4" /> {lang === "bn" ? "হিফজ মূল্যায়ন" : "Log Hifz"}
            </button>
          </div>
        }
      />

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-[#e2e9e5] bg-white p-1">
        {[
          { id: "classes" as const, bn: "শ্রেণি ও শাখা", en: "Classes & Sections" },
          { id: "subjects" as const, bn: "বিষয়সমূহ", en: "Subjects" },
          { id: "madrasa" as const, bn: "মাদ্রাসা ও হিফজ ট্র্যাকার", en: "Madrasa Hifz Tracker" },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === item.id ? "bg-[#0b6e4f] text-white shadow-sm" : "text-[#4a5e56]"
            }`}
          >
            {lang === "bn" ? item.bn : item.en}
          </button>
        ))}
      </div>

      {tab === "classes" && (
        <div className="grid gap-4 md:grid-cols-2">
          {classes.map((c) => (
            <div key={c.id} className="edu-card p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded bg-[#e6f4ef] px-2 py-0.5 text-[10px] font-bold text-[#0b6e4f]">{c.sector}</span>
                  <h3 className="mt-1.5 text-lg font-bold text-[#10201a]">{c.nameBn}</h3>
                  <p className="text-xs text-[#5c7068]">{c.name} • {c.code}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[#6e827a]">{lang === "bn" ? "মাসিক বেতন" : "Monthly Fee"}</p>
                  <p className="text-sm font-extrabold text-[#0b6e4f]">{formatBDT(c.monthlyFee, lang)}</p>
                  <p className="text-[11px] text-[#6e827a]">{localizeDigits(c._count.enrollments, lang)} {lang === "bn" ? "শিক্ষার্থী" : "students"}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {c.sections.map((s) => (
                  <div key={s.id} className="rounded-lg border border-[#e2e9e5] bg-[#f8faf9] px-3 py-1.5 text-xs">
                    <span className="font-bold text-[#064230]">{lang === "bn" ? "শাখা" : "Sec"} {s.name}</span>
                    <span className="mx-1.5 text-[#9fb1a9]">•</span>
                    <span className="text-[#4a5e56]">{s.groupName} ({s.shift})</span>
                    {s.roomNumber && <span className="ml-1.5 text-[#6e827a]">Room {s.roomNumber}</span>}
                  </div>
                ))}
                {c.sections.length === 0 && <p className="text-xs text-[#73877f]">এখনো কোনো শাখা যুক্ত করা হয়নি</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "subjects" && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button onClick={() => setModalKind("subject")} className="edu-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5">
              <Plus className="h-4 w-4" /> নতুন বিষয় যোগ করুন
            </button>
          </div>
          <div className="edu-card overflow-hidden">
            <table className="edu-table w-full">
              <thead>
                <tr><th>কোড</th><th>বিষয়ের নাম</th><th>সেক্টর</th><th>ধরন</th><th>পূর্ণমান</th></tr>
              </thead>
              <tbody>
                {subjects.map((s) => (
                  <tr key={s.id}>
                    <td className="font-mono text-xs font-bold text-[#064230]">{s.code}</td>
                    <td><p className="font-bold">{s.nameBn}</p><p className="text-xs text-[#6e827a]">{s.name}</p></td>
                    <td>{s.sector}</td>
                    <td><StatusBadge status={s.isOptional ? "OPTIONAL" : "ACTIVE"} label={s.isOptional ? "ঐচ্ছিক (৪র্থ)" : "বাধ্যতামূলক"} /></td>
                    <td>{localizeDigits(s.fullMarks, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "madrasa" && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#064230] p-5 text-white">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-bold">
              <Sparkles className="h-4 w-4" /> বাংলাদেশ মাদ্রাসা শিক্ষা কাঠামো
            </div>
            <p className="mt-1 text-base font-bold">
              এবতেদায়ী • দাখিল • আলিম • ফাজিল • কামিল • হিফজ • নাজেরা বিভাগ
            </p>
            <p className="mt-1 text-xs text-emerald-100/80">
              পারা, সুরা, আয়াত পরিসর ও তাজবিদ মূল্যায়ন ট্র্যাকিং — আবাসিক ও অনাবাসিক উভয় মাদ্রাসার জন্য উপযোগী।
            </p>
          </div>
          <div className="edu-card overflow-hidden">
            <table className="edu-table w-full">
              <thead>
                <tr><th>শিক্ষার্থী</th><th>বিভাগ</th><th>পারা</th><th>সুরা ও আয়াত</th><th>সবক মান</th><th>তাজবিদ মন্তব্য</th><th>তারিখ</th></tr>
              </thead>
              <tbody>
                {hifzRecords.map((h) => (
                  <tr key={h.id}>
                    <td><p className="font-bold">{h.student.nameBn}</p><p className="text-xs text-[#6e827a]">{h.student.studentNumber}</p></td>
                    <td><span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-bold text-[#0b6e4f]">{h.department}</span></td>
                    <td className="font-bold">পারা {localizeDigits(h.paraNumber, lang)}</td>
                    <td>{h.surahName} {h.ayahRange ? `(${h.ayahRange})` : ""}</td>
                    <td><StatusBadge status={h.sabaqStatus} /></td>
                    <td className="text-xs text-[#4a5e56]">{h.tajweedNote || "—"}</td>
                    <td className="text-xs">{formatDateLocal(h.assessedAt, lang)}</td>
                  </tr>
                ))}
                {hifzRecords.length === 0 && (
                  <tr><td colSpan={7} className="py-10 text-center text-sm text-[#6e827a]">কোনো হিফজ মূল্যায়ন পাওয়া যায়নি</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals */}
      <Modal open={modalKind === "class"} onClose={() => setModalKind(null)} title="নতুন শ্রেণি / স্তর যোগ করুন">
        <form onSubmit={(e) => submitKind(e, { kind: "class", ...clsForm, monthlyFee: Number(clsForm.monthlyFee), sortOrder: Number(clsForm.sortOrder) })} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">কোড (যেমন CLS-08)</label><input required className="edu-input" value={clsForm.code} onChange={(e) => setClsForm({ ...clsForm, code: e.target.value })} /></div>
            <div><label className="edu-label">সেক্টর</label><select className="edu-input" value={clsForm.sector} onChange={(e) => setClsForm({ ...clsForm, sector: e.target.value })}><option value="SCHOOL">School</option><option value="COLLEGE">College</option><option value="MADRASA">Madrasa</option><option value="KINDERGARTEN">Kindergarten</option></select></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">নাম (বাংলা)</label><input required className="edu-input" value={clsForm.nameBn} onChange={(e) => setClsForm({ ...clsForm, nameBn: e.target.value })} placeholder="অষ্টম শ্রেণি" /></div>
            <div><label className="edu-label">Name (English)</label><input required className="edu-input" value={clsForm.name} onChange={(e) => setClsForm({ ...clsForm, name: e.target.value })} placeholder="Class 8" /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">মাসিক বেতন (৳)</label><input type="number" className="edu-input" value={clsForm.monthlyFee} onChange={(e) => setClsForm({ ...clsForm, monthlyFee: e.target.value })} /></div>
            <div><label className="edu-label">ক্রম নম্বর</label><input type="number" className="edu-input" value={clsForm.sortOrder} onChange={(e) => setClsForm({ ...clsForm, sortOrder: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setModalKind(null)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button><button type="submit" className="edu-btn-primary px-5 py-2 text-xs">সংরক্ষণ</button></div>
        </form>
      </Modal>

      <Modal open={modalKind === "section"} onClose={() => setModalKind(null)} title="নতুন শাখা যোগ করুন">
        <form onSubmit={(e) => submitKind(e, { kind: "section", ...secForm })} className="space-y-3">
          <div><label className="edu-label">শ্রেণি</label><select className="edu-input" value={secForm.classLevelId} onChange={(e) => setSecForm({ ...secForm, classLevelId: e.target.value })}>{classes.map((c) => <option key={c.id} value={c.id}>{c.nameBn}</option>)}</select></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">শাখার নাম (EN)</label><input required className="edu-input" value={secForm.name} onChange={(e) => setSecForm({ ...secForm, name: e.target.value })} /></div>
            <div><label className="edu-label">বিভাগ / গ্রুপ</label><select className="edu-input" value={secForm.groupName} onChange={(e) => setSecForm({ ...secForm, groupName: e.target.value })}><option>General</option><option>Science</option><option>Humanities</option><option>Business Studies</option><option>Hifz</option></select></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">শিফট</label><select className="edu-input" value={secForm.shift} onChange={(e) => setSecForm({ ...secForm, shift: e.target.value })}><option value="MORNING">Morning</option><option value="DAY">Day</option><option value="EVENING">Evening</option></select></div>
            <div><label className="edu-label">রুম নম্বর</label><input className="edu-input" value={secForm.roomNumber} onChange={(e) => setSecForm({ ...secForm, roomNumber: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setModalKind(null)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button><button type="submit" className="edu-btn-primary px-5 py-2 text-xs">সংরক্ষণ</button></div>
        </form>
      </Modal>

      <Modal open={modalKind === "subject"} onClose={() => setModalKind(null)} title="নতুন বিষয় যোগ করুন">
        <form onSubmit={(e) => submitKind(e, { kind: "subject", ...subForm, fullMarks: Number(subForm.fullMarks) })} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">কোড</label><input required className="edu-input" value={subForm.code} onChange={(e) => setSubForm({ ...subForm, code: e.target.value })} /></div>
            <div><label className="edu-label">পূর্ণমান</label><input type="number" className="edu-input" value={subForm.fullMarks} onChange={(e) => setSubForm({ ...subForm, fullMarks: e.target.value })} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">নাম (বাংলা)</label><input required className="edu-input" value={subForm.nameBn} onChange={(e) => setSubForm({ ...subForm, nameBn: e.target.value })} /></div>
            <div><label className="edu-label">Name (EN)</label><input required className="edu-input" value={subForm.name} onChange={(e) => setSubForm({ ...subForm, name: e.target.value })} /></div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={subForm.isOptional} onChange={(e) => setSubForm({ ...subForm, isOptional: e.target.checked })} /> ঐচ্ছিক (৪র্থ) বিষয়</label>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setModalKind(null)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button><button type="submit" className="edu-btn-primary px-5 py-2 text-xs">সংরক্ষণ</button></div>
        </form>
      </Modal>

      <Modal open={modalKind === "hifz"} onClose={() => setModalKind(null)} title="হিফজ ও নাজেরা মূল্যায়ন এন্ট্রি">
        <form onSubmit={(e) => submitKind(e, { kind: "hifz", ...hifzForm, paraNumber: Number(hifzForm.paraNumber) })} className="space-y-3">
          <div><label className="edu-label">শিক্ষার্থী</label><select className="edu-input" value={hifzForm.studentId} onChange={(e) => setHifzForm({ ...hifzForm, studentId: e.target.value })}>{students.map((s) => <option key={s.id} value={s.id}>{s.nameBn} ({s.studentNumber})</option>)}</select></div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="edu-label">বিভাগ</label><select className="edu-input" value={hifzForm.department} onChange={(e) => setHifzForm({ ...hifzForm, department: e.target.value })}><option value="HIFZ">Hifz</option><option value="NAZERA">Nazera</option><option value="QAIDA">Qaida</option></select></div>
            <div><label className="edu-label">পারা (১–৩০)</label><input type="number" min={1} max={30} className="edu-input" value={hifzForm.paraNumber} onChange={(e) => setHifzForm({ ...hifzForm, paraNumber: e.target.value })} /></div>
            <div><label className="edu-label">সবক মান</label><select className="edu-input" value={hifzForm.sabaqStatus} onChange={(e) => setHifzForm({ ...hifzForm, sabaqStatus: e.target.value })}><option value="EXCELLENT">EXCELLENT</option><option value="GOOD">GOOD</option><option value="NEEDS_REVISION">NEEDS_REVISION</option></select></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">সুরা নাম</label><input required className="edu-input" placeholder="সুরা ইয়াসিন" value={hifzForm.surahName} onChange={(e) => setHifzForm({ ...hifzForm, surahName: e.target.value })} /></div>
            <div><label className="edu-label">আয়াত পরিসর</label><input className="edu-input" placeholder="১–২৫" value={hifzForm.ayahRange} onChange={(e) => setHifzForm({ ...hifzForm, ayahRange: e.target.value })} /></div>
          </div>
          <div><label className="edu-label">তাজবিদ / মাখরাজ মন্তব্য</label><input className="edu-input" value={hifzForm.tajweedNote} onChange={(e) => setHifzForm({ ...hifzForm, tajweedNote: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setModalKind(null)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button><button type="submit" className="edu-btn-primary px-5 py-2 text-xs">সংরক্ষণ</button></div>
        </form>
      </Modal>
    </div>
  );
}
