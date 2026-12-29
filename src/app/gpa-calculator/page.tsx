"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calculator, Plus, RotateCcw, Trash2 } from "lucide-react";
import { calculateBDGrade, calculateOverallGPA, toBanglaDigits } from "@/lib/utils";

interface Row {
  id: string;
  subject: string;
  marks: string;
  isOptional: boolean;
}

const INITIAL: Row[] = [
  { id: "1", subject: "বাংলা", marks: "82", isOptional: false },
  { id: "2", subject: "ইংরেজি", marks: "78", isOptional: false },
  { id: "3", subject: "গণিত", marks: "88", isOptional: false },
  { id: "4", subject: "পদার্থবিজ্ঞান", marks: "80", isOptional: false },
  { id: "5", subject: "রসায়ন", marks: "74", isOptional: false },
  { id: "6", subject: "তথ্য ও যোগাযোগ প্রযুক্তি", marks: "90", isOptional: false },
  { id: "7", subject: "উচ্চতর গণিত (৪র্থ বিষয়)", marks: "85", isOptional: true },
];

export default function GpaCalculatorPage() {
  const [rows, setRows] = useState<Row[]>(INITIAL);

  const validItems = rows.map((r) => ({
    obtained: Math.max(0, Math.min(100, Number(r.marks || 0))),
    fullMarks: 100,
    isOptional: r.isOptional,
  }));
  const overall = calculateOverallGPA(validItems);

  const addRow = () => {
    setRows([
      ...rows,
      { id: String(Date.now()), subject: "নতুন বিষয়", marks: "70", isOptional: false },
    ]);
  };

  return (
    <div className="min-h-screen bg-[#f3f6f4] py-8 px-4">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0b6e4f] hover:underline">
            <ArrowLeft className="h-4 w-4" /> মূল পাতা
          </Link>
          <Link href="/signup" className="edu-btn-primary px-4 py-2 text-xs">
            ফ্রি শুরু করুন
          </Link>
        </div>

        <div className="rounded-2xl bg-[#064230] p-6 text-white shadow-md flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Calculator className="h-4 w-4" /> Bangladesh Education Board Scale
            </p>
            <h1 className="mt-1 text-2xl font-extrabold">BD GPA ৫.০ ক্যালকুলেটর</h1>
            <p className="text-xs text-emerald-100/80">SSC / HSC / দাখিল — ৪র্থ (ঐচ্ছিক) বিষয়ের বোনাস নিয়মসহ</p>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/20 px-6 py-4 text-center">
            <p className="text-[11px] font-semibold text-emerald-200">আপনার GPA</p>
            <p className="text-4xl font-extrabold text-[#f59e0b]">{overall.gpa.toFixed(2)}</p>
            <p className={`text-xs font-bold ${overall.status === "PASS" ? "text-emerald-300" : "text-red-300"}`}>
              Grade {overall.letter} • {overall.status === "PASS" ? "উত্তীর্ণ" : `${toBanglaDigits(overall.failedCount)} বিষয়ে অকৃতকার্য`}
            </p>
          </div>
        </div>

        <div className="edu-card p-5 space-y-3">
          <div className="overflow-x-auto">
            <table className="edu-table w-full">
              <thead>
                <tr><th>বিষয়</th><th>প্রাপ্ত নম্বর (১০০)</th><th>গ্রেড</th><th>পয়েন্ট</th><th>৪র্থ বিষয়</th><th></th></tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const g = calculateBDGrade(Number(r.marks || 0), 100);
                  return (
                    <tr key={r.id}>
                      <td><input className="edu-input py-1.5" value={r.subject} onChange={(e) => setRows(rows.map((x) => x.id === r.id ? { ...x, subject: e.target.value } : x))} /></td>
                      <td><input type="number" min={0} max={100} className="edu-input w-24 py-1.5" value={r.marks} onChange={(e) => setRows(rows.map((x) => x.id === r.id ? { ...x, marks: e.target.value } : x))} /></td>
                      <td className={`font-bold ${g.status === "FAIL" ? "text-red-600" : "text-[#064230]"}`}>{g.letter}</td>
                      <td className="font-bold">{g.point.toFixed(2)}</td>
                      <td>
                        <input
                          type="checkbox"
                          checked={r.isOptional}
                          onChange={(e) => setRows(rows.map((x) => x.id === r.id ? { ...x, isOptional: e.target.checked } : x))}
                        />
                      </td>
                      <td>
                        <button onClick={() => setRows(rows.filter((x) => x.id !== r.id))} className="text-red-500 hover:text-red-700">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <button onClick={addRow} className="edu-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"><Plus className="h-4 w-4" /> বিষয় যোগ করুন</button>
            <button onClick={() => setRows(INITIAL)} className="edu-btn-ghost px-4 py-2 text-xs inline-flex items-center gap-1.5"><RotateCcw className="h-4 w-4" /> রিসেট</button>
          </div>
        </div>
      </div>
    </div>
  );
}
