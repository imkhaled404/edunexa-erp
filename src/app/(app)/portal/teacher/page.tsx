"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, BookOpen, CalendarClock, CheckSquare, NotebookPen, UserCheck } from "lucide-react";
import { useApp } from "@/components/providers";
import { LoadingState, PageHeader } from "@/components/ui";
import { formatDateLocal } from "@/lib/utils";

export default function TeacherPortalPage() {
  const { lang } = useApp();
  const [data, setData] = useState<{
    teacher: { nameBn: string; designation: string; department: string; subjectArea?: string } | null;
    assignments: Array<{ id: string; classLevel: { nameBn: string }; subject: { nameBn: string } }>;
    routines: Array<{ id: string; dayOfWeek: string; periodNo: number; startTime: string; section: { name: string; classLevel: { nameBn: string } }; subject: { nameBn: string } }>;
    homeworks: Array<{ id: string; title: string; dueDate: string; classLevel: { nameBn: string }; subject: { nameBn: string } }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v1/portal?type=teacher")
      .then((r) => r.json())
      .then((j) => setData(j.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title={lang === "bn" ? "শিক্ষক পোর্টাল (Module 13)" : "Teacher Portal"}
        subtitle={data.teacher ? `${data.teacher.nameBn} — ${data.teacher.designation} (${data.teacher.subjectArea || data.teacher.department})` : "Teaching workspace"}
        actions={
          <div className="flex gap-2">
            <Link href="/attendance" className="edu-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5">
              <CheckSquare className="h-4 w-4" /> হাজিরা নিন
            </Link>
            <Link href="/exams" className="edu-btn-accent px-3.5 py-2 text-xs inline-flex items-center gap-1.5">
              <Award className="h-4 w-4" /> নম্বর এন্ট্রি
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <div className="edu-card p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#064230]">
            <BookOpen className="h-4 w-4 text-[#0b6e4f]" /> বরাদ্দকৃত শ্রেণি ও বিষয়
          </h2>
          <div className="space-y-2">
            {data.assignments.map((a) => (
              <div key={a.id} className="rounded-xl bg-[#e6f4ef] px-3.5 py-2.5 text-xs font-bold text-[#064230]">
                {a.classLevel.nameBn} — {a.subject.nameBn}
              </div>
            ))}
            {data.assignments.length === 0 && <p className="text-xs text-[#6e827a]">কোনো অ্যাসাইনমেন্ট নেই।</p>}
          </div>
        </div>

        <div className="edu-card p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#064230]">
            <CalendarClock className="h-4 w-4 text-[#0b6e4f]" /> আমার ক্লাস রুটিন
          </h2>
          <div className="space-y-2 text-xs">
            {data.routines.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-xl border border-[#e2e9e5] bg-[#f9fcfa] px-3 py-2">
                <div>
                  <p className="font-bold text-[#10201a]">{r.subject.nameBn}</p>
                  <p className="text-[#6e827a]">{r.section.classLevel.nameBn} ({r.section.name})</p>
                </div>
                <span className="font-semibold text-[#0b6e4f]">{r.dayOfWeek} {r.startTime}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="edu-card p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#064230]">
            <NotebookPen className="h-4 w-4 text-amber-600" /> প্রদত্ত বাড়ির কাজ
          </h2>
          <div className="space-y-2 text-xs">
            {data.homeworks.map((h) => (
              <div key={h.id} className="rounded-xl border border-[#e2e9e5] bg-[#f9fcfa] p-3">
                <p className="font-bold text-[#10201a]">{h.title}</p>
                <p className="text-[#6e827a]">{h.classLevel.nameBn} • শেষ: {formatDateLocal(h.dueDate, "bn")}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
