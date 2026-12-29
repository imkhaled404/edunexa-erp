"use client";

import React, { useEffect, useState } from "react";
import { Award, CheckSquare, CreditCard, HeartHandshake, NotebookPen } from "lucide-react";
import { useApp } from "@/components/providers";
import { LoadingState, PageHeader, StatusBadge } from "@/components/ui";
import { formatBDT, formatDateLocal, localizeDigits } from "@/lib/utils";

interface Child {
  id: string;
  name: string;
  nameBn: string;
  studentNumber: string;
  enrollments: Array<{ classLevel: { nameBn: string }; section?: { name: string } | null; rollNo: number }>;
  attendances: Array<{ date: string; status: string }>;
  examResults: Array<{ gpa: string; gradeLetter: string; resultStatus: string; exam: { nameBn: string } }>;
  invoices: Array<{ invoiceNo: string; titleBn?: string; dueAmount: string; status: string }>;
}

export default function ParentPortalPage() {
  const { lang } = useApp();
  const [children, setChildren] = useState<Child[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [homeworks, setHomeworks] = useState<Array<{ id: string; title: string; dueDate: string; subject: { nameBn: string } }>>([]);
  const [notices, setNotices] = useState<Array<{ id: string; titleBn?: string; title: string; body: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v1/portal?type=parent")
      .then((r) => r.json())
      .then((j) => {
        if (j.data) {
          setChildren(j.data.students);
          setHomeworks(j.data.homeworks);
          setNotices(j.data.notices);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;
  const child = children[selectedIdx];

  return (
    <div className="space-y-5">
      <PageHeader
        title={lang === "bn" ? "অভিভাবক পোর্টাল (Module 12)" : "Parent & Guardian Portal"}
        subtitle={lang === "bn" ? "সন্তানের উপস্থিতি, পরীক্ষার ফলাফল, বাড়ির কাজ ও বকেয়া ফি এক নজরে দেখুন" : "Multi-child attendance, results, homework & fee status"}
      />

      {/* Multi-Child Switcher */}
      <div className="flex flex-wrap gap-2.5">
        {children.map((c, idx) => (
          <button
            key={c.id}
            onClick={() => setSelectedIdx(idx)}
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-left transition ${
              idx === selectedIdx
                ? "border-[#0b6e4f] bg-[#064230] text-white shadow-sm"
                : "border-[#e2e9e5] bg-white text-[#10201a] hover:border-[#0b6e4f]"
            }`}
          >
            <HeartHandshake className="h-4 w-4 text-amber-400" />
            <div>
              <p className="text-xs font-bold">{c.nameBn}</p>
              <p className={`text-[10px] ${idx === selectedIdx ? "text-emerald-100" : "text-[#6e827a]"}`}>
                {c.enrollments[0]?.classLevel?.nameBn} • রোল {localizeDigits(c.enrollments[0]?.rollNo ?? 1, "bn")}
              </p>
            </div>
          </button>
        ))}
      </div>

      {child && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="edu-card p-5">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#064230]">
                <CheckSquare className="h-4 w-4 text-[#0b6e4f]" /> সাম্প্রতিক হাজিরা
              </h2>
              <div className="flex flex-wrap gap-2">
                {child.attendances.map((a, i) => (
                  <div key={i} className="rounded-lg border border-[#e2e9e5] bg-[#f9fcfa] px-3 py-2 text-center">
                    <p className="text-[10px] text-[#6e827a]">{formatDateLocal(a.date, "bn")}</p>
                    <div className="mt-1"><StatusBadge status={a.status} /></div>
                  </div>
                ))}
              </div>
            </div>

            <div className="edu-card p-5">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#064230]">
                <Award className="h-4 w-4 text-[#0b6e4f]" /> পরীক্ষার ফলাফল
              </h2>
              {child.examResults.length > 0 ? (
                <div className="space-y-2.5">
                  {child.examResults.map((r, i) => (
                    <div key={i} className="flex items-center justify-between rounded-xl bg-[#f4faf7] border border-emerald-200 px-4 py-3">
                      <div>
                        <p className="text-sm font-bold text-[#064230]">{r.exam.nameBn}</p>
                        <StatusBadge status={r.resultStatus} />
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-extrabold text-[#0b6e4f]">{Number(r.gpa).toFixed(2)}</p>
                        <p className="text-xs font-bold text-[#4a5e56]">Grade {r.gradeLetter}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#6e827a]">এখনো কোনো প্রকাশিত ফলাফল নেই।</p>
              )}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <div className="edu-card p-5">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#064230]">
                <CreditCard className="h-4 w-4 text-amber-600" /> ফি ও বকেয়া তথ্য
              </h2>
              <div className="space-y-2">
                {child.invoices.map((inv) => (
                  <div key={inv.invoiceNo} className="flex items-center justify-between rounded-xl border border-[#e2e9e5] p-3">
                    <div>
                      <p className="text-xs font-bold">{inv.titleBn || inv.invoiceNo}</p>
                      <StatusBadge status={inv.status} />
                    </div>
                    <p className={`text-sm font-extrabold ${Number(inv.dueAmount) > 0 ? "text-red-600" : "text-emerald-700"}`}>
                      {formatBDT(inv.dueAmount, lang)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="edu-card p-5">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#064230]">
                <NotebookPen className="h-4 w-4 text-[#0b6e4f]" /> বাড়ির কাজ ও নোটিশ
              </h2>
              <div className="space-y-2">
                {homeworks.slice(0, 3).map((h) => (
                  <div key={h.id} className="rounded-xl bg-[#f9fcfa] p-3 text-xs border border-[#e2e9e5]">
                    <p className="font-bold text-[#10201a]">{h.title}</p>
                    <p className="text-[#6e827a]">{h.subject.nameBn} • শেষ তারিখ: {formatDateLocal(h.dueDate, "bn")}</p>
                  </div>
                ))}
                {notices.slice(0, 2).map((n) => (
                  <div key={n.id} className="rounded-xl bg-amber-50/70 p-3 text-xs border border-amber-200">
                    <p className="font-bold text-amber-950">{n.titleBn || n.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-amber-900/80">{n.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
