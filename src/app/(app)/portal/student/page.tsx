"use client";

import React, { useEffect, useState } from "react";
import { Award, CalendarClock, GraduationCap, NotebookPen, QrCode } from "lucide-react";
import { useApp } from "@/components/providers";
import { LoadingState, PageHeader, StatusBadge } from "@/components/ui";
import { formatDateLocal, localizeDigits } from "@/lib/utils";

export default function StudentPortalPage() {
  const { lang } = useApp();
  const [data, setData] = useState<{
    student: {
      name: string;
      nameBn: string;
      studentNumber: string;
      bloodGroup?: string;
      enrollments: Array<{ classLevel: { nameBn: string }; section?: { name: string }; rollNo: number }>;
      attendances: Array<{ status: string }>;
      examResults: Array<{ gpa: string; gradeLetter: string; exam: { nameBn: string }; meritPosition: number | null }>;
    } | null;
    routines: Array<{ id: string; dayOfWeek: string; periodNo: number; startTime: string; subject: { nameBn: string }; roomNo?: string }>;
    homeworks: Array<{ id: string; title: string; dueDate: string; subject: { nameBn: string } }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v1/portal?type=student")
      .then((r) => r.json())
      .then((j) => setData(j.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) return <LoadingState />;
  const st = data.student;
  if (!st) return <div className="edu-card p-8 text-center">শিক্ষার্থী পাওয়া যায়নি।</div>;

  const presentCnt = st.attendances.filter((a) => a.status === "PRESENT" || a.status === "LATE").length;
  const attPct = st.attendances.length > 0 ? Math.round((presentCnt / st.attendances.length) * 100) : 100;

  return (
    <div className="space-y-5">
      <PageHeader
        title={lang === "bn" ? "শিক্ষার্থী পোর্টাল (Module 13)" : "Student Portal"}
        subtitle={`${st.nameBn} • ${st.enrollments[0]?.classLevel?.nameBn ?? ""} • রোল ${localizeDigits(st.enrollments[0]?.rollNo ?? 1, "bn")}`}
      />

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Digital ID Card */}
        <div className="edu-card overflow-hidden lg:col-span-4 border-2 border-[#064230]">
          <div className="bg-[#064230] p-5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f59e0b] text-lg font-extrabold text-[#10201a]">
                {st.nameBn.slice(0, 1)}
              </div>
              <div>
                <h2 className="text-base font-extrabold">{st.nameBn}</h2>
                <p className="font-mono text-xs text-emerald-200">{st.studentNumber}</p>
              </div>
            </div>
          </div>
          <div className="p-5 space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-[#6e827a]">উপস্থিতির হার</span><strong className="text-[#0b6e4f]">{localizeDigits(attPct, "bn")}%</strong></div>
            <div className="flex justify-between"><span className="text-[#6e827a]">রক্তের গ্রুপ</span><strong className="text-rose-700">{st.bloodGroup || "—"}</strong></div>
            <div className="flex justify-center rounded-xl border border-dashed border-[#0b6e4f]/40 bg-[#f9fcfa] py-3">
              <QrCode className="h-14 w-14 text-[#064230]" />
            </div>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-8">
          <div className="edu-card p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#064230]">
              <Award className="h-4 w-4 text-[#0b6e4f]" /> সর্বশেষ ফলাফল
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {st.examResults.map((r, i) => (
                <div key={i} className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#064230]">{r.exam.nameBn}</p>
                    <p className="text-[11px] text-[#546960]">মেধাক্রম: {r.meritPosition ? `#${localizeDigits(r.meritPosition, "bn")}` : "—"}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-extrabold text-[#0b6e4f]">{Number(r.gpa).toFixed(2)}</p>
                    <StatusBadge status="PASS" label={`Grade ${r.gradeLetter}`} />
                  </div>
                </div>
              ))}
              {st.examResults.length === 0 && <p className="text-xs text-[#6e827a]">কোনো ফলাফল পাওয়া যায়নি।</p>}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="edu-card p-5">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#064230]">
                <CalendarClock className="h-4 w-4 text-[#0b6e4f]" /> ক্লাস রুটিন
              </h2>
              <div className="space-y-2 text-xs">
                {data.routines.slice(0, 5).map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-lg bg-[#f8faf9] px-3 py-2 border border-[#e2e9e5]">
                    <span className="font-bold text-[#064230]">{r.subject.nameBn}</span>
                    <span className="text-[#5c7068]">{r.dayOfWeek} • {r.startTime}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="edu-card p-5">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#064230]">
                <NotebookPen className="h-4 w-4 text-amber-600" /> বাড়ির কাজ
              </h2>
              <div className="space-y-2 text-xs">
                {data.homeworks.slice(0, 4).map((h) => (
                  <div key={h.id} className="rounded-lg bg-[#f8faf9] px-3 py-2 border border-[#e2e9e5]">
                    <p className="font-bold text-[#10201a]">{h.title}</p>
                    <p className="text-[#6e827a]">{h.subject.nameBn} • {formatDateLocal(h.dueDate, "bn")}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
