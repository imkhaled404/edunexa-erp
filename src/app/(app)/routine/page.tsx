"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Plus, Printer, Trash2 } from "lucide-react";
import { useApp } from "@/components/providers";
import { LoadingState, Modal, PageHeader } from "@/components/ui";
import { localizeDigits } from "@/lib/utils";

const DAYS = [
  { code: "SUN", bn: "রবিবার", en: "Sun" },
  { code: "MON", bn: "সোমবার", en: "Mon" },
  { code: "TUE", bn: "মঙ্গলবার", en: "Tue" },
  { code: "WED", bn: "বুধবার", en: "Wed" },
  { code: "THU", bn: "বৃহস্পতিবার", en: "Thu" },
];
const PERIODS = [1, 2, 3, 4, 5];

interface RoutineItem {
  id: string;
  dayOfWeek: string;
  periodNo: number;
  startTime: string;
  endTime: string;
  roomNo?: string;
  sectionId: string;
  subject: { name: string; nameBn: string };
  teacher?: { name: string; nameBn: string } | null;
  section: { name: string; classLevel: { nameBn: string } };
}

export default function RoutinePage() {
  const { lang, toast } = useApp();
  const [sections, setSections] = useState<Array<{ id: string; name: string; classLevel: { nameBn: string } }>>([]);
  const [subjects, setSubjects] = useState<Array<{ id: string; nameBn: string; name: string }>>([]);
  const [teachers, setTeachers] = useState<Array<{ id: string; nameBn: string; name: string }>>([]);
  const [entries, setEntries] = useState<RoutineItem[]>([]);
  const [sectionId, setSectionId] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    dayOfWeek: "SUN",
    periodNo: "1",
    startTime: "08:30",
    endTime: "09:15",
    subjectId: "",
    teacherId: "",
    roomNo: "201",
  });

  const load = useCallback((secId?: string) => {
    setLoading(true);
    const qs = secId ? `?sectionId=${secId}` : "";
    fetch(`/api/v1/routine${qs}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.data) {
          setSections(j.data.sections);
          setSubjects(j.data.subjects);
          setTeachers(j.data.teachers);
          setEntries(j.data.entries);
          if (!secId && j.data.sections[0]) {
            const first = j.data.sections.find((s: { classLevel: { nameBn: string } }) => s.classLevel.nameBn.includes("নবম")) ?? j.data.sections[0];
            setSectionId(first.id);
          }
          if (j.data.subjects[0]) setForm((f) => ({ ...f, subjectId: f.subjectId || j.data.subjects[0].id }));
          if (j.data.teachers[0]) setForm((f) => ({ ...f, teacherId: f.teacherId || j.data.teachers[0].id }));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const visibleEntries = sectionId ? entries.filter((e) => e.sectionId === sectionId) : entries;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/routine", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        sectionId,
        periodNo: Number(form.periodNo),
        teacherId: form.teacherId || null,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error?.message || "কনফ্লিক্ট পাওয়া গেছে!", "error");
      return;
    }
    toast("ক্লাস রুটিন সফলভাবে আপডেট হয়েছে!");
    setOpen(false);
    load(sectionId);
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/v1/routine?id=${id}`, { method: "DELETE" });
    toast("পিরিয়ড মুছে ফেলা হয়েছে।", "info");
    load(sectionId);
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title={lang === "bn" ? "ক্লাস রুটিন ব্যবস্থাপনা (Module 05)" : "Class Routine Management"}
        subtitle={lang === "bn" ? "শিক্ষক ও রুম কনফ্লিক্ট ডিটেকশনসহ সাপ্তাহিক ক্লাস রুটিন" : "Weekly schedule builder with automatic teacher & room conflict detection"}
        actions={
          <>
            <button onClick={() => window.print()} className="edu-btn-ghost px-3.5 py-2 text-xs inline-flex items-center gap-1.5">
              <Printer className="h-4 w-4 text-[#0b6e4f]" /> {lang === "bn" ? "প্রিন্ট রুটিন" : "Print"}
            </button>
            <button onClick={() => setOpen(true)} className="edu-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
              <Plus className="h-4 w-4" /> {lang === "bn" ? "পিরিয়ড যুক্ত করুন" : "Add Period"}
            </button>
          </>
        }
      />

      <div className="edu-card flex flex-wrap items-center gap-3 p-4 no-print">
        <label className="text-xs font-bold text-[#064230]">{lang === "bn" ? "শ্রেণি ও শাখা নির্বাচন:" : "Section:"}</label>
        <select
          className="edu-input sm:w-64"
          value={sectionId}
          onChange={(e) => {
            setSectionId(e.target.value);
            load(e.target.value);
          }}
        >
          {sections.map((s) => (
            <option key={s.id} value={s.id}>{s.classLevel.nameBn} — শাখা {s.name}</option>
          ))}
        </select>
      </div>

      <div className="edu-card overflow-hidden print-card">
        <div className="overflow-x-auto">
          <table className="edu-table w-full min-w-[760px]">
            <thead>
              <tr>
                <th className="w-32">{lang === "bn" ? "বার" : "Day"}</th>
                {PERIODS.map((p) => (
                  <th key={p}>{lang === "bn" ? `পিরিয়ড ${localizeDigits(p, "bn")}` : `Period ${p}`}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DAYS.map((d) => (
                <tr key={d.code}>
                  <td className="font-bold text-[#064230] bg-[#f8faf9]">
                    {lang === "bn" ? d.bn : d.en}
                  </td>
                  {PERIODS.map((p) => {
                    const slot = visibleEntries.find((e) => e.dayOfWeek === d.code && e.periodNo === p);
                    return (
                      <td key={p} className="align-top">
                        {slot ? (
                          <div className="group relative rounded-xl border border-emerald-200 bg-emerald-50/60 p-2.5">
                            <p className="text-xs font-bold text-[#064230]">
                              {lang === "bn" ? slot.subject.nameBn : slot.subject.name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#4a5e56]">
                              {slot.teacher ? (lang === "bn" ? slot.teacher.nameBn : slot.teacher.name) : "—"}
                            </p>
                            <div className="mt-1 flex items-center justify-between text-[10px] text-[#6e827a]">
                              <span>{slot.startTime}–{slot.endTime}</span>
                              {slot.roomNo && <span className="rounded bg-white px-1.5 py-0.5 font-semibold">Room {slot.roomNo}</span>}
                            </div>
                            <button
                              onClick={() => handleDelete(slot.id)}
                              className="absolute right-1.5 top-1.5 hidden rounded p-1 text-red-600 hover:bg-red-100 group-hover:block no-print"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-[#b2c2ba]">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="রুটিনে পিরিয়ড যুক্ত করুন (কনফ্লিক্ট চেকসহ)">
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">বার</label><select className="edu-input" value={form.dayOfWeek} onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })}>{DAYS.map((d) => <option key={d.code} value={d.code}>{d.bn}</option>)}</select></div>
            <div><label className="edu-label">পিরিয়ড</label><select className="edu-input" value={form.periodNo} onChange={(e) => setForm({ ...form, periodNo: e.target.value })}>{PERIODS.map((p) => <option key={p} value={p}>পিরিয়ড {p}</option>)}</select></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">বিষয়</label><select className="edu-input" value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>{subjects.map((s) => <option key={s.id} value={s.id}>{s.nameBn}</option>)}</select></div>
            <div><label className="edu-label">শিক্ষক</label><select className="edu-input" value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })}>{teachers.map((t) => <option key={t.id} value={t.id}>{t.nameBn}</option>)}</select></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="edu-label">শুরু</label><input type="time" className="edu-input" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
            <div><label className="edu-label">শেষ</label><input type="time" className="edu-input" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></div>
            <div><label className="edu-label">রুম নং</label><input className="edu-input" value={form.roomNo} onChange={(e) => setForm({ ...form, roomNo: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setOpen(false)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button><button type="submit" className="edu-btn-primary px-5 py-2 text-xs">সংরক্ষণ</button></div>
        </form>
      </Modal>
    </div>
  );
}
