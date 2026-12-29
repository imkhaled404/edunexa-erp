"use client";

import React, { useEffect, useState, useCallback } from "react";
import { NotebookPen, Plus } from "lucide-react";
import { useApp } from "@/components/providers";
import { LoadingState, Modal, PageHeader } from "@/components/ui";
import { formatDateLocal } from "@/lib/utils";

interface HomeworkItem {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  classLevel: { nameBn: string };
  subject: { nameBn: string };
  teacher?: { nameBn: string } | null;
}

export default function HomeworkPage() {
  const { lang, toast } = useApp();
  const [homeworks, setHomeworks] = useState<HomeworkItem[]>([]);
  const [classes, setClasses] = useState<Array<{ id: string; nameBn: string }>>([]);
  const [subjects, setSubjects] = useState<Array<{ id: string; nameBn: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ classLevelId: "", subjectId: "", title: "", description: "", dueDate: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10) });

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/v1/homework")
      .then((r) => r.json())
      .then((j) => {
        if (j.data) {
          setHomeworks(j.data.homeworks);
          setClasses(j.data.classes);
          setSubjects(j.data.subjects);
          if (j.data.classes[0]) setForm((f) => ({ ...f, classLevelId: f.classLevelId || j.data.classes[0].id }));
          if (j.data.subjects[0]) setForm((f) => ({ ...f, subjectId: f.subjectId || j.data.subjects[0].id }));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/homework", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (!res.ok) {
      toast("সংরক্ষণ ব্যর্থ হয়েছে", "error");
      return;
    }
    toast("নতুন বাড়ির কাজ প্রকাশিত হয়েছে!");
    setOpen(false);
    setForm({ ...form, title: "", description: "" });
    load();
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title={lang === "bn" ? "বাড়ির কাজ ও LMS অ্যাসাইনমেন্ট (Modules 14 & 15)" : "Homework & LMS Assignments"}
        subtitle={lang === "bn" ? "শ্রেণি ও বিষয়ভিত্তিক বাড়ির কাজ, জমাদানের সময়সীমা ও নির্দেশনা" : "Class-wise homework, assignments & submission deadlines"}
        actions={
          <button onClick={() => setOpen(true)} className="edu-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
            <Plus className="h-4 w-4" /> নতুন বাড়ির কাজ
          </button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {homeworks.map((h) => (
          <div key={h.id} className="edu-card edu-card-hover p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded bg-[#e6f4ef] px-2 py-0.5 text-[11px] font-bold text-[#0b6e4f]">{h.classLevel.nameBn}</span>
                <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">{h.subject.nameBn}</span>
              </div>
              <h3 className="mt-3 text-base font-bold text-[#10201a] flex items-start gap-2">
                <NotebookPen className="mt-0.5 h-4 w-4 shrink-0 text-[#0b6e4f]" />
                {h.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#52665e]">{h.description}</p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-[#edf2ef] pt-3 text-[11px] text-[#6e827a]">
              <span>জমার শেষ তারিখ: <strong className="text-[#064230]">{formatDateLocal(h.dueDate, lang)}</strong></span>
              <span>{h.teacher?.nameBn || "শিক্ষক"}</span>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="নতুন বাড়ির কাজ দিন">
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">শ্রেণি</label><select className="edu-input" value={form.classLevelId} onChange={(e) => setForm({ ...form, classLevelId: e.target.value })}>{classes.map((c) => <option key={c.id} value={c.id}>{c.nameBn}</option>)}</select></div>
            <div><label className="edu-label">বিষয়</label><select className="edu-input" value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>{subjects.map((s) => <option key={s.id} value={s.id}>{s.nameBn}</option>)}</select></div>
          </div>
          <div><label className="edu-label">শিরোনাম</label><input required className="edu-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div><label className="edu-label">বিস্তারিত নির্দেশনা</label><textarea required rows={3} className="edu-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div><label className="edu-label">জমাদানের শেষ তারিখ</label><input type="date" required className="edu-input" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setOpen(false)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button><button type="submit" className="edu-btn-primary px-5 py-2 text-xs">প্রকাশ করুন</button></div>
        </form>
      </Modal>
    </div>
  );
}
