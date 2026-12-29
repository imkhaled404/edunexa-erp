"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Download, IdCard, Plus, Printer, QrCode, Search } from "lucide-react";
import { useApp } from "@/components/providers";
import { LoadingState, Modal, PageHeader, StatusBadge } from "@/components/ui";
import { csvEscape, formatBDT, localizeDigits } from "@/lib/utils";

interface StudentItem {
  id: string;
  studentNumber: string;
  name: string;
  nameBn: string;
  gender: string;
  bloodGroup?: string;
  fatherName: string;
  motherName?: string;
  guardianPhone: string;
  presentAddress?: string;
  scholarshipType?: string;
  status: string;
  enrollments: Array<{
    rollNo: number;
    groupName: string;
    classLevel: { id: string; name: string; nameBn: string };
    section?: { name: string; nameBn?: string } | null;
  }>;
  invoices: Array<{ dueAmount: string }>;
  examResults: Array<{ gpa: string; gradeLetter: string; resultStatus: string }>;
}

interface ClassItem {
  id: string;
  name: string;
  nameBn: string;
  sections: Array<{ id: string; name: string }>;
}

export default function StudentsPage() {
  const { lang, toast } = useApp();
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentItem | null>(null);
  const [form, setForm] = useState({
    name: "",
    nameBn: "",
    gender: "MALE",
    bloodGroup: "O+",
    fatherName: "",
    motherName: "",
    guardianPhone: "",
    presentAddress: "Dhaka, Bangladesh",
    classLevelId: "",
    sectionId: "",
    scholarshipType: "",
  });

  const load = useCallback(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (search.trim()) qs.set("search", search.trim());
    if (classFilter) qs.set("classLevelId", classFilter);
    fetch(`/api/v1/students?${qs.toString()}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.data) {
          setStudents(j.data.students);
          setClasses(j.data.classes);
          if (j.data.classes[0] && !form.classLevelId) {
            setForm((f) => ({
              ...f,
              classLevelId: j.data.classes[0].id,
              sectionId: j.data.classes[0].sections[0]?.id ?? "",
            }));
          }
        }
      })
      .finally(() => setLoading(false));
  }, [search, classFilter]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, sectionId: form.sectionId || null }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error?.message || "ব্যর্থ হয়েছে", "error");
      return;
    }
    toast(`শিক্ষার্থী যুক্ত হয়েছে! ID: ${json.data.studentNumber}`);
    setCreateOpen(false);
    setForm({ ...form, name: "", nameBn: "", fatherName: "", motherName: "", guardianPhone: "", scholarshipType: "" });
    load();
  };

  const handleExportCsv = () => {
    const header = ["Student ID", "Name (EN)", "Name (BN)", "Class", "Roll", "Blood Group", "Guardian Phone", "Due BDT", "Status"];
    const rows = students.map((s) => {
      const en = s.enrollments[0];
      const due = s.invoices.reduce((sum, i) => sum + Number(i.dueAmount), 0);
      return [
        s.studentNumber, s.name, s.nameBn, en?.classLevel?.name ?? "", en?.rollNo ?? "",
        s.bloodGroup ?? "", s.guardianPhone, due, s.status,
      ].map(csvEscape).join(",");
    });
    const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "edunexa-students.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedClass = classes.find((c) => c.id === form.classLevelId);

  return (
    <div className="space-y-5">
      <PageHeader
        title={lang === "bn" ? "শিক্ষার্থী তথ্য ব্যবস্থা — SIS (Module 03)" : "Student Information System"}
        subtitle={lang === "bn" ? "শিক্ষার্থীর পূর্ণাঙ্গ প্রোফাইল, ডিজিটাল QR আইডি কার্ড, বকেয়া ও ফলাফল সারসংক্ষেপ" : "Complete profiles, digital QR ID cards, fees due & exam snapshots"}
        actions={
          <>
            <button onClick={handleExportCsv} className="edu-btn-ghost px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5">
              <Download className="h-4 w-4 text-[#0b6e4f]" /> CSV
            </button>
            <button onClick={() => setCreateOpen(true)} className="edu-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
              <Plus className="h-4 w-4" />
              {lang === "bn" ? "নতুন শিক্ষার্থী" : "Add Student"}
            </button>
          </>
        }
      />

      {/* Search & Filter */}
      <div className="edu-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#6e827a]" />
          <input
            className="edu-input pl-9"
            placeholder={lang === "bn" ? "নাম, আইডি বা মোবাইল নম্বর দিয়ে খুঁজুন..." : "Search by name, ID or phone..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="edu-input sm:w-56"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
        >
          <option value="">{lang === "bn" ? "সকল শ্রেণি" : "All Classes"}</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>{lang === "bn" ? c.nameBn : c.name}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <div className="edu-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="edu-table w-full">
              <thead>
                <tr>
                  <th>{lang === "bn" ? "আইডি" : "ID"}</th>
                  <th>{lang === "bn" ? "শিক্ষার্থী" : "Student"}</th>
                  <th>{lang === "bn" ? "শ্রেণি ও রোল" : "Class / Roll"}</th>
                  <th>{lang === "bn" ? "রক্ত ও অভিভাবক" : "Blood / Guardian"}</th>
                  <th>{lang === "bn" ? "বকেয়া ফি" : "Due"}</th>
                  <th>{lang === "bn" ? "সর্বশেষ GPA" : "Last GPA"}</th>
                  <th>{lang === "bn" ? "অবস্থা" : "Status"}</th>
                  <th>{lang === "bn" ? "আইডি কার্ড" : "ID Card"}</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const en = s.enrollments[0];
                  const due = s.invoices.reduce((sum, i) => sum + Number(i.dueAmount), 0);
                  const res = s.examResults[0];
                  return (
                    <tr key={s.id}>
                      <td className="font-mono text-xs font-bold text-[#064230]">{s.studentNumber}</td>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e6f4ef] text-xs font-bold text-[#0b6e4f]">
                            {(s.nameBn || s.name).slice(0, 1)}
                          </div>
                          <div>
                            <p className="font-bold">{lang === "bn" ? s.nameBn : s.name}</p>
                            <p className="text-xs text-[#6e827a]">{s.name}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <p className="text-xs font-semibold">{en ? (lang === "bn" ? en.classLevel.nameBn : en.classLevel.name) : "—"}</p>
                        <p className="text-xs text-[#6e827a]">
                          {en ? `${lang === "bn" ? "রোল" : "Roll"}: ${localizeDigits(en.rollNo, lang)} • ${en.section?.name ?? "A"}` : ""}
                        </p>
                      </td>
                      <td>
                        <p className="text-xs font-semibold">{s.fatherName} {s.bloodGroup && <span className="ml-1 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">{s.bloodGroup}</span>}</p>
                        <p className="text-xs text-[#6e827a]">{s.guardianPhone}</p>
                      </td>
                      <td className={`text-xs font-bold ${due > 0 ? "text-red-600" : "text-emerald-700"}`}>
                        {formatBDT(due, lang)}
                      </td>
                      <td className="text-xs font-bold">
                        {res ? `${res.gradeLetter} (${Number(res.gpa).toFixed(2)})` : "—"}
                      </td>
                      <td><StatusBadge status={s.status} /></td>
                      <td>
                        <button
                          onClick={() => setSelectedStudent(s)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#e6f4ef] px-2.5 py-1 text-xs font-semibold text-[#0b6e4f] hover:bg-[#0b6e4f] hover:text-white"
                        >
                          <IdCard className="h-3.5 w-3.5" />
                          {lang === "bn" ? "ডিজিটাল আইডি" : "ID Card"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {students.length === 0 && (
                  <tr><td colSpan={8} className="py-10 text-center text-sm text-[#6e827a]">কোনো শিক্ষার্থী পাওয়া যায়নি</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Student Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title={lang === "bn" ? "নতুন শিক্ষার্থী ভর্তি করুন" : "Register New Student"}>
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">নাম (বাংলা)</label><input required className="edu-input" value={form.nameBn} onChange={(e) => setForm({ ...form, nameBn: e.target.value })} /></div>
            <div><label className="edu-label">Full Name (English)</label><input required className="edu-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="edu-label">পিতার নাম</label><input required className="edu-input" value={form.fatherName} onChange={(e) => setForm({ ...form, fatherName: e.target.value })} /></div>
            <div><label className="edu-label">মাতার নাম</label><input className="edu-input" value={form.motherName} onChange={(e) => setForm({ ...form, motherName: e.target.value })} /></div>
            <div><label className="edu-label">রক্তের গ্রুপ</label><select className="edu-input" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>{["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((b) => <option key={b}>{b}</option>)}</select></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="edu-label">শ্রেণি</label>
              <select className="edu-input" value={form.classLevelId} onChange={(e) => {
                const c = classes.find((x) => x.id === e.target.value);
                setForm({ ...form, classLevelId: e.target.value, sectionId: c?.sections[0]?.id ?? "" });
              }}>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.nameBn}</option>)}
              </select>
            </div>
            <div>
              <label className="edu-label">শাখা</label>
              <select className="edu-input" value={form.sectionId} onChange={(e) => setForm({ ...form, sectionId: e.target.value })}>
                {(selectedClass?.sections ?? []).map((sec) => <option key={sec.id} value={sec.id}>{sec.name}</option>)}
              </select>
            </div>
            <div><label className="edu-label">অভিভাবকের মোবাইল</label><input required className="edu-input" value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button>
            <button type="submit" className="edu-btn-primary px-5 py-2 text-xs">সংরক্ষণ করুন</button>
          </div>
        </form>
      </Modal>

      {/* Printable Digital QR ID Card Modal */}
      <Modal
        open={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        title={lang === "bn" ? "ডিজিটাল স্টুডেন্ট আইডি কার্ড" : "Digital Student ID Card"}
        maxWidth="max-w-md"
      >
        {selectedStudent && (
          <div className="space-y-4">
            <div className="print-card overflow-hidden rounded-2xl border-2 border-[#064230] bg-white shadow-md">
              <div className="bg-[#064230] px-5 py-4 text-center text-white">
                <p className="text-sm font-extrabold tracking-wide">EduNexa Smart Campus</p>
                <p className="text-[11px] text-amber-300 font-semibold">DIGITAL STUDENT IDENTITY CARD</p>
              </div>
              <div className="p-5 text-center">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#e6f4ef] bg-[#0b6e4f] text-2xl font-extrabold text-white shadow">
                  {(selectedStudent.nameBn || selectedStudent.name).slice(0, 1)}
                </div>
                <h3 className="mt-3 text-lg font-extrabold text-[#10201a]">{selectedStudent.nameBn}</h3>
                <p className="text-xs font-semibold text-[#5c7068]">{selectedStudent.name}</p>
                <p className="mt-1 inline-block rounded-full bg-[#fef3c7] px-3 py-0.5 font-mono text-xs font-bold text-amber-950">
                  {selectedStudent.studentNumber}
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[#f4f7f5] p-3 text-left text-xs">
                  <div><span className="text-[#6e827a]">শ্রেণি:</span> <strong>{selectedStudent.enrollments[0]?.classLevel?.nameBn}</strong></div>
                  <div><span className="text-[#6e827a]">রোল:</span> <strong>{localizeDigits(selectedStudent.enrollments[0]?.rollNo ?? 1, "bn")}</strong></div>
                  <div><span className="text-[#6e827a]">রক্তের গ্রুপ:</span> <strong className="text-rose-700">{selectedStudent.bloodGroup || "—"}</strong></div>
                  <div><span className="text-[#6e827a]">ফোন:</span> <strong>{selectedStudent.guardianPhone}</strong></div>
                </div>
                <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#0b6e4f]/40 bg-[#f9fcfa] py-3">
                  <QrCode className="h-12 w-12 text-[#064230]" />
                  <div className="text-left">
                    <p className="text-[10px] font-bold text-[#0b6e4f]">QR ATTENDANCE READY</p>
                    <p className="font-mono text-[10px] text-[#5c7068]">SCAN: {selectedStudent.studentNumber}</p>
                  </div>
                </div>
              </div>
            </div>
            <button onClick={() => window.print()} className="edu-btn-primary w-full py-2.5 text-xs inline-flex items-center justify-center gap-2 no-print">
              <Printer className="h-4 w-4" /> আইডি কার্ড প্রিন্ট করুন
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
