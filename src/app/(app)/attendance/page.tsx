"use client";

import React, { useEffect, useState, useCallback } from "react";
import { CheckCheck, QrCode, Save } from "lucide-react";
import { useApp } from "@/components/providers";
import { LoadingState, PageHeader } from "@/components/ui";
import { localizeDigits } from "@/lib/utils";

type Status = "PRESENT" | "ABSENT" | "LATE" | "LEAVE";

interface StudentAtt {
  studentId: string;
  studentNumber: string;
  name: string;
  nameBn: string;
  rollNo: number;
  classLevelName: string;
  sectionId: string | null;
  sectionName: string;
  todayStatus: Status | null;
  attendancePct: number;
}

interface StaffAtt {
  employeeId: string;
  code: string;
  name: string;
  nameBn: string;
  designation: string;
  todayStatus: Status | null;
}

export default function AttendancePage() {
  const { lang, toast } = useApp();
  const [mode, setMode] = useState<"STUDENT" | "STAFF">("STUDENT");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState<StudentAtt[]>([]);
  const [employees, setEmployees] = useState<StaffAtt[]>([]);
  const [marks, setMarks] = useState<Record<string, Status>>({});
  const [notifyAbsent, setNotifyAbsent] = useState(true);
  const [qrInput, setQrInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    fetch(`/api/v1/attendance?date=${date}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.data) {
          setStudents(j.data.students);
          setEmployees(j.data.employees);
          const next: Record<string, Status> = {};
          for (const s of j.data.students as StudentAtt[]) {
            next[s.studentId] = s.todayStatus ?? "PRESENT";
          }
          for (const e of j.data.employees as StaffAtt[]) {
            next[e.employeeId] = e.todayStatus ?? "PRESENT";
          }
          setMarks(next);
        }
      })
      .finally(() => setLoading(false));
  }, [date]);

  useEffect(() => { load(); }, [load]);

  const markAllPresent = () => {
    const next = { ...marks };
    if (mode === "STUDENT") students.forEach((s) => (next[s.studentId] = "PRESENT"));
    else employees.forEach((e) => (next[e.employeeId] = "PRESENT"));
    setMarks(next);
  };

  const handleQrScan = (e: React.FormEvent) => {
    e.preventDefault();
    const st = students.find((s) => s.studentNumber.toLowerCase() === qrInput.trim().toLowerCase());
    if (!st) {
      toast("QR / আইডি নম্বর পাওয়া যায়নি", "error");
      return;
    }
    setMarks((prev) => ({ ...prev, [st.studentId]: "PRESENT" }));
    toast(`${st.nameBn} — উপস্থিত চিহ্নিত ✓`);
    setQrInput("");
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const entries =
        mode === "STUDENT"
          ? students.map((s) => ({ targetId: s.studentId, sectionId: s.sectionId, status: marks[s.studentId] ?? "PRESENT" }))
          : employees.map((e) => ({ targetId: e.employeeId, status: marks[e.employeeId] ?? "PRESENT" }));
      const res = await fetch("/api/v1/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, mode, method: "MANUAL", notifyAbsent, entries }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error?.message || "সংরক্ষণ ব্যর্থ", "error");
        return;
      }
      toast(
        `হাজিরা সংরক্ষিত! (${localizeDigits(json.data.saved, lang)} জন${json.data.queuedSms ? `, ${localizeDigits(json.data.queuedSms, lang)}টি SMS কিউতে` : ""})`
      );
      load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={lang === "bn" ? "উপস্থিতি ব্যবস্থাপনা (Module 06)" : "Attendance Management"}
        subtitle={lang === "bn" ? "শিক্ষার্থী ও শিক্ষকদের দৈনিক হাজিরা, QR স্ক্যান ও অনুপস্থিতির স্বয়ংক্রিয় SMS অ্যালার্ট" : "Daily student & staff attendance with QR check-in & guardian SMS alerts"}
        actions={
          <>
            <button onClick={markAllPresent} className="edu-btn-ghost px-3.5 py-2 text-xs inline-flex items-center gap-1.5">
              <CheckCheck className="h-4 w-4 text-[#0b6e4f]" /> {lang === "bn" ? "সবাই উপস্থিত" : "All Present"}
            </button>
            <button disabled={saving} onClick={handleSave} className="edu-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
              <Save className="h-4 w-4" /> {saving ? "সংরক্ষণ হচ্ছে..." : lang === "bn" ? "হাজিরা সেভ করুন" : "Save Attendance"}
            </button>
          </>
        }
      />

      <div className="edu-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl bg-[#f1f5f3] p-1">
            <button onClick={() => setMode("STUDENT")} className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${mode === "STUDENT" ? "bg-[#0b6e4f] text-white" : "text-[#4a5e56]"}`}>
              {lang === "bn" ? "শিক্ষার্থী" : "Students"}
            </button>
            <button onClick={() => setMode("STAFF")} className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${mode === "STAFF" ? "bg-[#0b6e4f] text-white" : "text-[#4a5e56]"}`}>
              {lang === "bn" ? "শিক্ষক ও স্টাফ" : "Teachers & Staff"}
            </button>
          </div>
          <input type="date" className="edu-input w-44" value={date} onChange={(e) => setDate(e.target.value)} />
          {mode === "STUDENT" && (
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#4a5e56]">
              <input type="checkbox" checked={notifyAbsent} onChange={(e) => setNotifyAbsent(e.target.checked)} />
              {lang === "bn" ? "অনুপস্থিত SMS কিউ" : "Queue Absent SMS"}
            </label>
          )}
        </div>

        {mode === "STUDENT" && (
          <form onSubmit={handleQrScan} className="flex items-center gap-2">
            <div className="relative">
              <QrCode className="absolute left-2.5 top-2.5 h-4 w-4 text-[#0b6e4f]" />
              <input
                className="edu-input w-48 pl-8 text-xs"
                placeholder="Scan ID (AD-2026-001)"
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
              />
            </div>
            <button type="submit" className="edu-btn-accent px-3 py-2 text-xs">QR ✓</button>
          </form>
        )}
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <div className="edu-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="edu-table w-full">
              <thead>
                <tr>
                  <th>{lang === "bn" ? "আইডি / রোল" : "ID / Roll"}</th>
                  <th>{lang === "bn" ? "নাম" : "Name"}</th>
                  <th>{lang === "bn" ? (mode === "STUDENT" ? "শ্রেণি ও উপস্থিতির হার" : "পদবি") : "Details"}</th>
                  <th>{lang === "bn" ? "আজকের অবস্থা" : "Status"}</th>
                </tr>
              </thead>
              <tbody>
                {mode === "STUDENT"
                  ? students.map((s) => (
                      <tr key={s.studentId}>
                        <td className="font-mono text-xs font-bold">{s.studentNumber} • {localizeDigits(s.rollNo, lang)}</td>
                        <td><p className="font-bold">{s.nameBn}</p><p className="text-xs text-[#6e827a]">{s.name}</p></td>
                        <td>
                          <p className="text-xs font-semibold">{s.classLevelName} ({s.sectionName})</p>
                          <p className={`text-[11px] font-bold ${s.attendancePct < 75 ? "text-red-600" : "text-emerald-700"}`}>
                            {localizeDigits(s.attendancePct, lang)}% {lang === "bn" ? "মাসিক উপস্থিতি" : "attendance"}
                            {s.attendancePct < 75 && " ⚠ কম"}
                          </p>
                        </td>
                        <td>
                          <div className="flex flex-wrap gap-1.5">
                            {(["PRESENT", "ABSENT", "LATE", "LEAVE"] as Status[]).map((st) => {
                              const active = (marks[s.studentId] ?? "PRESENT") === st;
                              const styles: Record<Status, string> = {
                                PRESENT: active ? "bg-[#0b6e4f] text-white" : "bg-emerald-50 text-emerald-700",
                                ABSENT: active ? "bg-red-600 text-white" : "bg-red-50 text-red-700",
                                LATE: active ? "bg-amber-500 text-stone-950" : "bg-amber-50 text-amber-800",
                                LEAVE: active ? "bg-sky-600 text-white" : "bg-sky-50 text-sky-700",
                              };
                              const labelBn: Record<Status, string> = { PRESENT: "উপস্থিত", ABSENT: "অনুপস্থিত", LATE: "বিলম্ব", LEAVE: "ছুটি" };
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => setMarks((prev) => ({ ...prev, [s.studentId]: st }))}
                                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${styles[st]}`}
                                >
                                  {lang === "bn" ? labelBn[st] : st}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    ))
                  : employees.map((emp) => (
                      <tr key={emp.employeeId}>
                        <td className="font-mono text-xs font-bold">{emp.code}</td>
                        <td><p className="font-bold">{emp.nameBn}</p><p className="text-xs text-[#6e827a]">{emp.name}</p></td>
                        <td className="text-xs font-semibold">{emp.designation}</td>
                        <td>
                          <div className="flex flex-wrap gap-1.5">
                            {(["PRESENT", "ABSENT", "LATE", "LEAVE"] as Status[]).map((st) => {
                              const active = (marks[emp.employeeId] ?? "PRESENT") === st;
                              const styles: Record<Status, string> = {
                                PRESENT: active ? "bg-[#0b6e4f] text-white" : "bg-emerald-50 text-emerald-700",
                                ABSENT: active ? "bg-red-600 text-white" : "bg-red-50 text-red-700",
                                LATE: active ? "bg-amber-500 text-stone-950" : "bg-amber-50 text-amber-800",
                                LEAVE: active ? "bg-sky-600 text-white" : "bg-sky-50 text-sky-700",
                              };
                              const labelBn: Record<Status, string> = { PRESENT: "উপস্থিত", ABSENT: "অনুপস্থিত", LATE: "বিলম্ব", LEAVE: "ছুটি" };
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => setMarks((prev) => ({ ...prev, [emp.employeeId]: st }))}
                                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${styles[st]}`}
                                >
                                  {lang === "bn" ? labelBn[st] : st}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
