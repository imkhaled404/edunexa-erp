"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink, Plus, UserCheck } from "lucide-react";
import { useApp } from "@/components/providers";
import { LoadingState, Modal, PageHeader, StatusBadge } from "@/components/ui";
import { localizeDigits } from "@/lib/utils";

interface Application {
  id: string;
  applicationNo: string;
  applicantName: string;
  applicantNameBn?: string;
  fatherName: string;
  guardianPhone: string;
  desiredClass: string;
  status: string;
  testScore?: string | null;
  feePaid: boolean;
  createdAt: string;
}

interface ClassItem {
  id: string;
  name: string;
  nameBn: string;
}

export default function AdmissionsPage() {
  const { lang, toast } = useApp();
  const [applications, setApplications] = useState<Application[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    applicantName: "",
    applicantNameBn: "",
    fatherName: "",
    guardianPhone: "",
    desiredClass: "Class 6",
    classLevelId: "",
    testScore: "",
  });

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/v1/admissions")
      .then((r) => r.json())
      .then((j) => {
        if (j.data) {
          setApplications(j.data.applications);
          setClasses(j.data.classes);
          if (j.data.classes[0] && !form.classLevelId) {
            setForm((f) => ({ ...f, classLevelId: j.data.classes[0].id, desiredClass: j.data.classes[0].name }));
          }
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/admissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        testScore: form.testScore ? Number(form.testScore) : null,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error?.message || "ব্যর্থ হয়েছে", "error");
      return;
    }
    toast("ভর্তি আবেদন যুক্ত হয়েছে!");
    setModalOpen(false);
    setForm({ ...form, applicantName: "", applicantNameBn: "", fatherName: "", guardianPhone: "", testScore: "" });
    load();
  };

  const updateStatus = async (id: string, status: string, enrollNow = false) => {
    const res = await fetch("/api/v1/admissions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, enrollNow }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error?.message || "আপডেট ব্যর্থ হয়েছে", "error");
      return;
    }
    toast(enrollNow ? "শিক্ষার্থী সফলভাবে SIS-এ এনরোল হয়েছে!" : "আবেদনের অবস্থা আপডেট হয়েছে।");
    load();
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title={lang === "bn" ? "ভর্তি ব্যবস্থাপনা (Module 02)" : "Admission Management"}
        subtitle={lang === "bn" ? "অনলাইন আবেদন, যাচাই, মেরিট লিস্ট ও এক ক্লিকে শিক্ষার্থী এনরোলমেন্ট" : "Applications, verification, merit list & one-click student enrollment"}
        actions={
          <>
            <Link href="/apply" target="_blank" className="edu-btn-ghost px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5">
              <ExternalLink className="h-4 w-4 text-[#0b6e4f]" />
              {lang === "bn" ? "পাবলিক ভর্তি পোর্টাল" : "Public Apply Link"}
            </Link>
            <button onClick={() => setModalOpen(true)} className="edu-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
              <Plus className="h-4 w-4" />
              {lang === "bn" ? "নতুন আবেদন" : "New Application"}
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: lang === "bn" ? "মোট আবেদন" : "Total", val: applications.length, cls: "text-[#064230]" },
          { label: lang === "bn" ? "নতুন আবেদন" : "Applied", val: applications.filter((a) => a.status === "APPLIED").length, cls: "text-sky-700" },
          { label: lang === "bn" ? "মেরিট লিস্ট" : "Merit List", val: applications.filter((a) => a.status === "MERIT_LIST").length, cls: "text-amber-700" },
          { label: lang === "bn" ? "এনরোল্ড" : "Enrolled", val: applications.filter((a) => a.status === "ENROLLED").length, cls: "text-emerald-700" },
        ].map((k) => (
          <div key={k.label} className="edu-card p-4">
            <p className="text-xs font-semibold text-[#5c7068]">{k.label}</p>
            <p className={`mt-1 text-2xl font-extrabold ${k.cls}`}>{localizeDigits(k.val, lang)}</p>
          </div>
        ))}
      </div>

      <div className="edu-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="edu-table w-full">
            <thead>
              <tr>
                <th>{lang === "bn" ? "আবেদন নং" : "App No"}</th>
                <th>{lang === "bn" ? "শিক্ষার্থীর নাম" : "Applicant"}</th>
                <th>{lang === "bn" ? "পিতা ও মোবাইল" : "Guardian"}</th>
                <th>{lang === "bn" ? "শ্রেণি" : "Class"}</th>
                <th>{lang === "bn" ? "পরীক্ষার নম্বর" : "Test Score"}</th>
                <th>{lang === "bn" ? "অবস্থা" : "Status"}</th>
                <th>{lang === "bn" ? "কার্যক্রম" : "Actions"}</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((a) => (
                <tr key={a.id}>
                  <td className="font-mono text-xs font-bold text-[#064230]">{a.applicationNo}</td>
                  <td>
                    <p className="font-bold">{lang === "bn" ? a.applicantNameBn || a.applicantName : a.applicantName}</p>
                    <p className="text-xs text-[#6e827a]">{a.applicantName}</p>
                  </td>
                  <td>
                    <p className="text-xs font-medium">{a.fatherName}</p>
                    <p className="text-xs text-[#6e827a]">{a.guardianPhone}</p>
                  </td>
                  <td>{a.desiredClass}</td>
                  <td>{a.testScore ? localizeDigits(a.testScore, lang) : "—"}</td>
                  <td><StatusBadge status={a.status} /></td>
                  <td>
                    <div className="flex flex-wrap gap-1.5">
                      {a.status === "APPLIED" && (
                        <button
                          onClick={() => updateStatus(a.id, "VERIFIED")}
                          className="rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                        >
                          <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
                          {lang === "bn" ? "যাচাই" : "Verify"}
                        </button>
                      )}
                      {(a.status === "VERIFIED" || a.status === "APPLIED") && (
                        <button
                          onClick={() => updateStatus(a.id, "MERIT_LIST")}
                          className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                        >
                          {lang === "bn" ? "মেরিট" : "Merit"}
                        </button>
                      )}
                      {a.status !== "ENROLLED" && a.status !== "REJECTED" && (
                        <button
                          onClick={() => updateStatus(a.id, "ENROLLED", true)}
                          className="rounded-lg bg-[#0b6e4f] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#085a40]"
                        >
                          <UserCheck className="mr-1 inline h-3.5 w-3.5" />
                          {lang === "bn" ? "এনরোল করুন" : "Enroll"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {applications.length === 0 && (
                <tr><td colSpan={7} className="py-10 text-center text-sm text-[#6e827a]">কোনো আবেদন পাওয়া যায়নি</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={lang === "bn" ? "নতুন ভর্তি আবেদন যুক্ত করুন" : "New Admission Application"}>
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="edu-label">নাম (বাংলা)</label>
              <input required className="edu-input" value={form.applicantNameBn} onChange={(e) => setForm({ ...form, applicantNameBn: e.target.value })} />
            </div>
            <div>
              <label className="edu-label">Name (English)</label>
              <input required className="edu-input" value={form.applicantName} onChange={(e) => setForm({ ...form, applicantName: e.target.value })} />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="edu-label">পিতার নাম</label>
              <input required className="edu-input" value={form.fatherName} onChange={(e) => setForm({ ...form, fatherName: e.target.value })} />
            </div>
            <div>
              <label className="edu-label">অভিভাবকের মোবাইল</label>
              <input required className="edu-input" value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="edu-label">শ্রেণি</label>
              <select
                className="edu-input"
                value={form.classLevelId}
                onChange={(e) => {
                  const c = classes.find((x) => x.id === e.target.value);
                  setForm({ ...form, classLevelId: e.target.value, desiredClass: c?.name ?? form.desiredClass });
                }}
              >
                {classes.map((c) => <option key={c.id} value={c.id}>{c.nameBn} ({c.name})</option>)}
              </select>
            </div>
            <div>
              <label className="edu-label">ভর্তি পরীক্ষার নম্বর (ঐচ্ছিক)</label>
              <input type="number" className="edu-input" value={form.testScore} onChange={(e) => setForm({ ...form, testScore: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button>
            <button type="submit" className="edu-btn-primary px-5 py-2 text-xs">সংরক্ষণ করুন</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
