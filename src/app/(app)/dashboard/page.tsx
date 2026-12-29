"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  Bell,
  BookOpen,
  CalendarClock,
  CheckSquare,
  CreditCard,
  FileWarning,
  Layers,
  NotebookPen,
  Sparkles,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { useApp } from "@/components/providers";
import { dict, t } from "@/lib/i18n";
import { formatBDT, formatDateLocal, localizeDigits } from "@/lib/utils";
import { LoadingState, PageHeader, StatCard } from "@/components/ui";

interface DashboardData {
  kpis: {
    activeStudents: number;
    totalEmployees: number;
    presentToday: number;
    absentToday: number;
    studentLeaveToday: number;
    todayStaffLeave: number;
    todayIncome: number;
    todayPaymentCount: number;
    todayExpense: number;
    totalDue: number;
    dueStudentsCount: number;
    totalCollected: number;
    pendingAdmissions: number;
    pendingLeaves: number;
    planName: string;
    planNameBn: string;
    maxStudents: number;
    planEndsAt: string | null;
    tenantStatus: string;
  };
  charts: {
    monthlyTrend: Array<{ label: string; income: number; expense: number }>;
    classFees: Array<{ name: string; collected: number; due: number }>;
  };
  notices: Array<{ id: string; title: string; titleBn?: string; body: string; publishedAt: string; isPinned: boolean }>;
}

const QUICK_TILES = [
  { href: "/attendance", bn: "আজকের হাজিরা", en: "Attendance", icon: CheckSquare, tone: "bg-emerald-50 text-[#0b6e4f]" },
  { href: "/fees", bn: "ফি আদায়", en: "Collect Fee", icon: CreditCard, tone: "bg-amber-50 text-amber-700" },
  { href: "/admissions", bn: "নতুন ভর্তি", en: "Admission", icon: UserPlus, tone: "bg-sky-50 text-sky-700" },
  { href: "/exams", bn: "পরীক্ষা ও রেজাল্ট", en: "Exams & GPA", icon: Award, tone: "bg-emerald-50 text-[#0b6e4f]" },
  { href: "/homework", bn: "বাড়ির কাজ", en: "Homework", icon: NotebookPen, tone: "bg-amber-50 text-amber-700" },
  { href: "/routine", bn: "ক্লাস রুটিন", en: "Routine", icon: CalendarClock, tone: "bg-sky-50 text-sky-700" },
  { href: "/communications", bn: "নোটিশ দিন", en: "Notices", icon: Bell, tone: "bg-rose-50 text-rose-700" },
  { href: "/ai-assistant", bn: "AI সহকারী", en: "AI Assistant", icon: Sparkles, tone: "bg-[#fef3c7] text-amber-900" },
];

export default function DashboardPage() {
  const { lang } = useApp();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v1/dashboard")
      .then((r) => r.json())
      .then((j) => {
        if (j.data) setData(j.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <LoadingState text={t(dict.common.loading, lang)} />;
  }

  const { kpis, charts, notices } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${t(dict.dashboard.title, lang)} — ${formatDateLocal(new Date(), lang)}`}
        subtitle={
          lang === "bn"
            ? "প্রতিষ্ঠানের আজকের উপস্থিতি, ফি আদায়, বকেয়া, ভর্তি ও আর্থিক সারসংক্ষেপ"
            : "Live overview of attendance, fee collections, dues, admissions & finances"
        }
        actions={
          <div className="flex gap-2">
            <Link href="/admissions" className="edu-btn-ghost px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5">
              <UserPlus className="h-4 w-4 text-[#0b6e4f]" />
              {lang === "bn" ? "নতুন ভর্তি" : "New Admission"}
            </Link>
            <Link href="/fees" className="edu-btn-primary px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5">
              <CreditCard className="h-4 w-4" />
              {lang === "bn" ? "ফি সংগ্রহ করুন" : "Collect Fee"}
            </Link>
          </div>
        }
      />

      {/* Primary KPI Grid (AmarShikkha-inspired 4-col clean cards) */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard
          label={t(dict.dashboard.activeStudents, lang)}
          value={localizeDigits(kpis.activeStudents, lang)}
          sub={`${lang === "bn" ? "মোট শিক্ষক/স্টাফ" : "Total Staff"}: ${localizeDigits(kpis.totalEmployees, lang)}`}
          icon={<Users className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label={t(dict.dashboard.todayAttendance, lang)}
          value={localizeDigits(kpis.presentToday, lang)}
          sub={`${lang === "bn" ? "অনুপস্থিত" : "Absent"}: ${localizeDigits(kpis.absentToday, lang)} • ${lang === "bn" ? "ছুটি" : "Leave"}: ${localizeDigits(kpis.studentLeaveToday, lang)}`}
          icon={<CheckSquare className="h-5 w-5" />}
          tone="sky"
        />
        <StatCard
          label={t(dict.dashboard.todayIncome, lang)}
          value={formatBDT(kpis.todayIncome, lang)}
          sub={`${localizeDigits(kpis.todayPaymentCount, lang)} ${lang === "bn" ? "টি রসিদ আজ" : "receipts today"}`}
          icon={<TrendingUp className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label={t(dict.dashboard.todayExpense, lang)}
          value={formatBDT(kpis.todayExpense, lang)}
          sub={lang === "bn" ? "আজকের অনুমোদিত ভাউচার" : "Posted payment vouchers"}
          icon={<TrendingDown className="h-5 w-5" />}
          tone="slate"
        />
        <StatCard
          label={t(dict.dashboard.totalDue, lang)}
          value={formatBDT(kpis.totalDue, lang)}
          sub={`${localizeDigits(kpis.dueStudentsCount, lang)} ${lang === "bn" ? "জন শিক্ষার্থীর বকেয়া" : "students with due"}`}
          icon={<Wallet className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          label={t(dict.dashboard.pendingAdmissions, lang)}
          value={localizeDigits(kpis.pendingAdmissions, lang)}
          sub={lang === "bn" ? "যাচাই ও অনুমোদনের অপেক্ষায়" : "Awaiting verification"}
          icon={<UserPlus className="h-5 w-5" />}
          tone="sky"
        />
        <StatCard
          label={t(dict.dashboard.onLeave, lang)}
          value={`${localizeDigits(kpis.studentLeaveToday, lang)} ${lang === "bn" ? "শিক্ষার্থী" : "students"}`}
          sub={`${lang === "bn" ? "স্টাফ ছুটিতে" : "Staff on leave"}: ${localizeDigits(kpis.todayStaffLeave, lang)}`}
          icon={<BookOpen className="h-5 w-5" />}
          tone="rose"
        />
        <StatCard
          label={t(dict.dashboard.currentPlan, lang)}
          value={lang === "bn" ? kpis.planNameBn : kpis.planName}
          sub={`${localizeDigits(kpis.maxStudents, lang)} ${lang === "bn" ? "জন পর্যন্ত সীমা" : "student limit"}`}
          icon={<Layers className="h-5 w-5" />}
          tone="emerald"
        />
      </div>

      {/* Action Items Banner + Quick Actions Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="edu-card p-5 lg:col-span-5 border-l-4 border-l-[#f59e0b]">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#064230]">
            <FileWarning className="h-4 w-4 text-[#f59e0b]" />
            {t(dict.dashboard.actionItems, lang)}
          </h2>
          <div className="mt-3 space-y-2.5 text-sm">
            <Link href="/hr" className="flex items-center justify-between rounded-xl bg-amber-50/70 px-3.5 py-2.5 hover:bg-amber-100/70">
              <span className="font-medium text-amber-950">
                {lang === "bn" ? "ছুটির আবেদন অনুমোদনের অপেক্ষায়" : "Leave requests awaiting approval"}
              </span>
              <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-stone-950">
                {localizeDigits(kpis.pendingLeaves, lang)}
              </span>
            </Link>
            <Link href="/admissions" className="flex items-center justify-between rounded-xl bg-sky-50/70 px-3.5 py-2.5 hover:bg-sky-100/70">
              <span className="font-medium text-sky-950">
                {lang === "bn" ? "নতুন ভর্তি আবেদন পর্যালোচনা করুন" : "Review new admission applications"}
              </span>
              <span className="rounded-full bg-sky-600 px-2 py-0.5 text-xs font-bold text-white">
                {localizeDigits(kpis.pendingAdmissions, lang)}
              </span>
            </Link>
            <Link href="/fees" className="flex items-center justify-between rounded-xl bg-emerald-50/70 px-3.5 py-2.5 hover:bg-emerald-100/70">
              <span className="font-medium text-emerald-950">
                {lang === "bn" ? "মোট বকেয়া ফি ফলো-আপ ও SMS পাঠান" : "Follow up unpaid fee dues via SMS"}
              </span>
              <span className="rounded-full bg-[#0b6e4f] px-2 py-0.5 text-xs font-bold text-white">
                {formatBDT(kpis.totalDue, lang)}
              </span>
            </Link>
          </div>
        </div>

        {/* Quick Actions Grid (Inspired by AmarShikkha mobile tile grid) */}
        <div className="edu-card p-5 lg:col-span-7">
          <h2 className="mb-3 text-sm font-bold text-[#064230]">
            {t(dict.dashboard.quickActions, lang)}
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {QUICK_TILES.map((tile) => {
              const Icon = tile.icon;
              return (
                <Link
                  key={tile.href}
                  href={tile.href}
                  className="flex flex-col items-center justify-center gap-2 rounded-xl border border-[#e2e9e5] bg-[#f9fcfa] px-2 py-3.5 text-center transition hover:border-[#0b6e4f] hover:bg-white hover:shadow-sm"
                >
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tile.tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold text-[#1e3129]">
                    {lang === "bn" ? tile.bn : tile.en}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Analytics Charts Row */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="edu-card p-5 lg:col-span-7">
          <h2 className="mb-4 text-sm font-bold text-[#064230]">
            {t(dict.dashboard.incomeVsExpense, lang)}
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5ece8" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#4a5e56" }} />
                <YAxis tick={{ fontSize: 11, fill: "#4a5e56" }} />
                <Tooltip formatter={(v) => formatBDT(Number(v ?? 0), lang)} />
                <Legend />
                <Bar dataKey="income" name={lang === "bn" ? "আয়" : "Income"} fill="#0b6e4f" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expense" name={lang === "bn" ? "ব্যয়" : "Expense"} fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="edu-card p-5 lg:col-span-5">
          <h2 className="mb-4 text-sm font-bold text-[#064230]">
            {t(dict.dashboard.collectionVsDue, lang)}
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.classFees}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5ece8" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#4a5e56" }} />
                <YAxis tick={{ fontSize: 11, fill: "#4a5e56" }} />
                <Tooltip formatter={(v) => formatBDT(Number(v ?? 0), lang)} />
                <Legend />
                <Bar dataKey="collected" name={lang === "bn" ? "আদায়" : "Collected"} fill="#0b6e4f" radius={[6, 6, 0, 0]} />
                <Bar dataKey="due" name={lang === "bn" ? "বকেয়া" : "Due"} fill="#ef4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Notices */}
      <div className="edu-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#064230]">
            {lang === "bn" ? "সাম্প্রতিক নোটিশ বোর্ড" : "Recent Notices"}
          </h2>
          <Link href="/communications" className="text-xs font-semibold text-[#0b6e4f] hover:underline">
            {lang === "bn" ? "সব দেখুন →" : "View All →"}
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {notices.map((n) => (
            <div key={n.id} className="rounded-xl border border-[#e2e9e5] bg-[#f9fcfa] p-3.5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-bold text-[#10201a]">
                  {lang === "bn" ? n.titleBn || n.title : n.title}
                </h3>
                {n.isPinned && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                    PINNED
                  </span>
                )}
              </div>
              <p className="mt-1 line-clamp-2 text-xs text-[#546960]">{n.body}</p>
              <p className="mt-2 text-[11px] text-[#73877f]">{formatDateLocal(n.publishedAt, lang)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
