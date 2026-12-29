"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, FileCheck2, Search, UserPlus } from "lucide-react";

export default function PublicApplyPage() {
  const [tab, setTab] = useState<"apply" | "verify">("apply");
  const [form, setForm] = useState({
    tenantSlug: "adarsha",
    applicantName: "",
    applicantNameBn: "",
    gender: "MALE",
    fatherName: "",
    motherName: "",
    guardianPhone: "",
    desiredClass: "Class 6",
    previousSchool: "",
    birthRegNo: "",
    address: "",
  });
  const [submitted, setSubmitted] = useState<{ applicationNo: string; institutionName: string } | null>(null);
  const [verifyCode, setVerifyCode] = useState("EDX-AD-2026-8841");
  const [verifiedCert, setVerifiedCert] = useState<{
    serialNo: string;
    verifyCode: string;
    type: string;
    issuedAt: string;
    remarks: string;
    student: { name: string; nameBn: string; studentNumber: string };
    tenant: { name: string; nameBn: string };
  } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/v1/public/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error?.message || "আবেদন জমা হয়নি।");
      } else {
        setSubmitted({
          applicationNo: json.data.application.applicationNo,
          institutionName: json.data.institutionName,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setVerifiedCert(null);
    try {
      const res = await fetch(`/api/v1/public/apply?verify=${encodeURIComponent(verifyCode)}`);
      const json = await res.json();
      if (!res.ok) setError(json.error?.message || "কোডটি পাওয়া যায়নি।");
      else setVerifiedCert(json.data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f6f4] py-8 px-4">
      <div className="mx-auto max-w-3xl">
        <div className="mb-5 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0b6e4f] hover:underline">
            <ArrowLeft className="h-4 w-4" /> মূল পাতা
          </Link>
          <Link href="/login" className="edu-btn-ghost px-3.5 py-1.5 text-xs font-semibold">
            অ্যাডমিন লগইন
          </Link>
        </div>

        <div className="mb-6 rounded-2xl bg-[#064230] p-6 text-white shadow-md">
          <div className="flex items-center gap-3">
            <img src="/images/edunexa-logo.jpg" alt="EduNexa" className="h-11 w-11 rounded-xl" />
            <div>
              <h1 className="text-xl font-extrabold sm:text-2xl">
                অনলাইন ভর্তি পোর্টাল ও সনদ যাচাই
              </h1>
              <p className="text-xs text-emerald-100/80">
                EduNexa Public Portal • Direct Online Application & QR Certificate Verification
              </p>
            </div>
          </div>
        </div>

        <div className="edu-card p-6">
          <div className="mb-5 flex rounded-xl bg-[#f1f5f3] p-1">
            <button
              onClick={() => { setTab("apply"); setError(""); }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-bold ${
                tab === "apply" ? "bg-[#0b6e4f] text-white" : "text-[#4a5e56]"
              }`}
            >
              <UserPlus className="h-4 w-4" /> অনলাইন ভর্তি আবেদন
            </button>
            <button
              onClick={() => { setTab("verify"); setError(""); }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-bold ${
                tab === "verify" ? "bg-[#0b6e4f] text-white" : "text-[#4a5e56]"
              }`}
            >
              <FileCheck2 className="h-4 w-4" /> সনদ / QR কোড যাচাই
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          {tab === "apply" ? (
            submitted ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-[#0b6e4f]" />
                <h2 className="mt-3 text-xl font-bold text-[#064230]">আবেদন সফলভাবে জমা হয়েছে!</h2>
                <p className="mt-1 text-sm text-[#4a5e56]">{submitted.institutionName}</p>
                <div className="mt-4 inline-block rounded-xl bg-white px-5 py-3 border border-emerald-200">
                  <p className="text-xs text-[#647870]">আপনার ট্র্যাকিং / আবেদন নম্বর</p>
                  <p className="text-2xl font-extrabold text-[#0b6e4f]">{submitted.applicationNo}</p>
                </div>
                <div className="mt-6">
                  <button onClick={() => setSubmitted(null)} className="edu-btn-primary px-5 py-2 text-sm">
                    নতুন আবেদন করুন
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={submitApplication} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="edu-label">প্রতিষ্ঠান নির্বাচন করুন</label>
                    <select className="edu-input" value={form.tenantSlug} onChange={(e) => setForm({ ...form, tenantSlug: e.target.value })}>
                      <option value="adarsha">আদর্শ উচ্চ বিদ্যালয় ও কলেজ (ঢাকা)</option>
                      <option value="noor-madrasa">দারুল উলুম নূরানী ও দাখিল মাদ্রাসা (চট্টগ্রাম)</option>
                    </select>
                  </div>
                  <div>
                    <label className="edu-label">ভর্তির শ্রেণি</label>
                    <select className="edu-input" value={form.desiredClass} onChange={(e) => setForm({ ...form, desiredClass: e.target.value })}>
                      <option>Class 6</option>
                      <option>Class 9</option>
                      <option>Class 10 (SSC)</option>
                      <option>Class 11 (HSC)</option>
                      <option>Hifz Department</option>
                      <option>Dakhil Class 10</option>
                    </select>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="edu-label">শিক্ষার্থীর নাম (বাংলা)</label>
                    <input required className="edu-input" value={form.applicantNameBn} onChange={(e) => setForm({ ...form, applicantNameBn: e.target.value })} placeholder="যেমন: রাফসান আহমেদ" />
                  </div>
                  <div>
                    <label className="edu-label">Student Name (English)</label>
                    <input required className="edu-input" value={form.applicantName} onChange={(e) => setForm({ ...form, applicantName: e.target.value })} placeholder="Rafsan Ahmed" />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="edu-label">পিতার নাম</label>
                    <input required className="edu-input" value={form.fatherName} onChange={(e) => setForm({ ...form, fatherName: e.target.value })} />
                  </div>
                  <div>
                    <label className="edu-label">মাতার নাম</label>
                    <input className="edu-input" value={form.motherName} onChange={(e) => setForm({ ...form, motherName: e.target.value })} />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="edu-label">অভিভাবকের মোবাইল</label>
                    <input required className="edu-input" value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} placeholder="017XX-XXXXXX" />
                  </div>
                  <div>
                    <label className="edu-label">লিঙ্গ</label>
                    <select className="edu-input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                      <option value="MALE">ছাত্র</option>
                      <option value="FEMALE">ছাত্রী</option>
                    </select>
                  </div>
                  <div>
                    <label className="edu-label">জন্ম নিবন্ধন নম্বর</label>
                    <input className="edu-input" value={form.birthRegNo} onChange={(e) => setForm({ ...form, birthRegNo: e.target.value })} />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="edu-label">পূর্ববর্তী প্রতিষ্ঠান</label>
                    <input className="edu-input" value={form.previousSchool} onChange={(e) => setForm({ ...form, previousSchool: e.target.value })} />
                  </div>
                  <div>
                    <label className="edu-label">বর্তমান ঠিকানা</label>
                    <input className="edu-input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                  </div>
                </div>
                <button disabled={loading} type="submit" className="edu-btn-primary w-full py-3 text-sm">
                  {loading ? "জমা হচ্ছে..." : "আবেদন জমা দিন"}
                </button>
              </form>
            )
          ) : (
            <div className="space-y-5">
              <form onSubmit={handleVerify} className="flex flex-col gap-3 sm:flex-row">
                <input
                  className="edu-input flex-1"
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  placeholder="Verification Code (e.g. EDX-AD-2026-8841)"
                />
                <button disabled={loading} type="submit" className="edu-btn-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm">
                  <Search className="h-4 w-4" /> যাচাই করুন
                </button>
              </form>
              {verifiedCert && (
                <div className="rounded-2xl border-2 border-emerald-500 bg-emerald-50/70 p-6">
                  <div className="flex items-center gap-2 text-[#064230]">
                    <CheckCircle2 className="h-6 w-6 text-[#0b6e4f]" />
                    <span className="text-lg font-extrabold">সনদপত্রটি সঠিক ও যাচাইকৃত ✓</span>
                  </div>
                  <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <p><span className="text-[#5c7068]">প্রতিষ্ঠান:</span> <strong>{verifiedCert.tenant.nameBn}</strong></p>
                    <p><span className="text-[#5c7068]">সনদের ধরন:</span> <strong>{verifiedCert.type}</strong></p>
                    <p><span className="text-[#5c7068]">শিক্ষার্থীর নাম:</span> <strong>{verifiedCert.student.nameBn} ({verifiedCert.student.name})</strong></p>
                    <p><span className="text-[#5c7068]">আইডি নম্বর:</span> <strong>{verifiedCert.student.studentNumber}</strong></p>
                    <p><span className="text-[#5c7068]">সিরিয়াল নম্বর:</span> <strong>{verifiedCert.serialNo}</strong></p>
                    <p><span className="text-[#5c7068]">ভেরিফাই কোড:</span> <strong>{verifiedCert.verifyCode}</strong></p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
