"use client";

import React from "react";
import { X } from "lucide-react";

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between no-print">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#10201a] sm:text-2xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-0.5 text-sm text-[#52665e]">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const s = status.toUpperCase();
  let cls = "bg-slate-100 text-slate-700 border-slate-200";
  if (["ACTIVE", "PAID", "PRESENT", "PASS", "APPROVED", "ENROLLED", "LIVE", "EXCELLENT", "SENT"].includes(s)) {
    cls = "bg-emerald-50 text-emerald-700 border-emerald-200";
  } else if (["PARTIAL", "LATE", "PENDING", "VERIFIED", "MERIT_LIST", "TRIAL", "QUEUED", "GOOD", "ACTIVE_DEMO"].includes(s)) {
    cls = "bg-amber-50 text-amber-800 border-amber-200";
  } else if (["UNPAID", "ABSENT", "FAIL", "REJECTED", "SUSPENDED", "NEEDS_REVISION", "CANCELLED"].includes(s)) {
    cls = "bg-red-50 text-red-700 border-red-200";
  } else if (["LEAVE", "APPLIED", "INTERVIEW", "WAITING_LIST", "READY_SCHEMA", "DRAFT"].includes(s)) {
    cls = "bg-sky-50 text-sky-700 border-sky-200";
  }
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {label ?? status.replaceAll("_", " ")}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = "max-w-xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px] no-print">
      <div className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-[#e2e9e5]`}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#e2e9e5] bg-white px-5 py-3.5">
          <h2 className="text-base font-bold text-[#10201a]">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#61756d] hover:bg-[#f1f5f3] hover:text-[#10201a]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function LoadingState({ text = "লোড হচ্ছে..." }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-[#52665e]">
      <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#d3e5dd] border-t-[#0b6e4f]" />
      <p className="text-sm font-medium">{text}</p>
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
  icon,
  tone = "emerald",
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
  tone?: "emerald" | "amber" | "sky" | "rose" | "slate";
}) {
  const toneMap = {
    emerald: "bg-emerald-50 text-[#0b6e4f]",
    amber: "bg-amber-50 text-amber-700",
    sky: "bg-sky-50 text-sky-700",
    rose: "bg-rose-50 text-rose-700",
    slate: "bg-slate-100 text-slate-700",
  };
  return (
    <div className="edu-card edu-card-hover p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold text-[#5b7068]">{label}</p>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${toneMap[tone]}`}>
          {icon}
        </div>
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-[#10201a]">{value}</p>
      {sub && <p className="mt-1 text-xs text-[#6e827a]">{sub}</p>}
    </div>
  );
}
