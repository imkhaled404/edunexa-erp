"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Briefcase, Check, Plus, Printer, X } from "lucide-react";
import { useApp } from "@/components/providers";
import { LoadingState, Modal, PageHeader, StatusBadge } from "@/components/ui";
import { formatBDT, formatDateLocal, localizeDigits } from "@/lib/utils";

interface EmployeeItem {
  id: string;
  employeeCode: string;
  name: string;
  nameBn: string;
  category: string;
  designation: string;
  department: string;
  qualification?: string;
  phone: string;
  basicSalary: string;
  allowances: string;
  deductions: string;
}

interface LeaveItem {
  id: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: string;
  employee: { nameBn: string; designation: string };
}

interface PayrollRunItem {
  id: string;
  month: string;
  totalGross: string;
  totalNet: string;
  bonusAmount: string;
  status: string;
  payslips: Array<{
    id: string;
    basic: string;
    allowances: string;
    bonus: string;
    deductions: string;
    netPay: string;
    employee: { nameBn: string; employeeCode: string; designation: string };
  }>;
}

export default function HRPage() {
  const { lang, toast } = useApp();
  const [tab, setTab] = useState<"employees" | "leave" | "payroll">("employees");
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [leaves, setLeaves] = useState<LeaveItem[]>([]);
  const [runs, setRuns] = useState<PayrollRunItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [empOpen, setEmpOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [payslip, setPayslip] = useState<{ month: string; slip: PayrollRunItem["payslips"][0] } | null>(null);
  const [empForm, setEmpForm] = useState({ name: "", nameBn: "", category: "TEACHER", designation: "Assistant Teacher", department: "Academic", phone: "", basicSalary: "22000", allowances: "6000", deductions: "800" });
  const [payForm, setPayForm] = useState({ month: "2026-12", festivalBonusPct: "0" });

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/v1/hr")
      .then((r) => r.json())
      .then((j) => {
        if (j.data) {
          setEmployees(j.data.employees);
          setLeaves(j.data.leaveRequests);
          setRuns(j.data.payrollRuns);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleAddEmp = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/hr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_employee",
        ...empForm,
        basicSalary: Number(empForm.basicSalary),
        allowances: Number(empForm.allowances),
        deductions: Number(empForm.deductions),
      }),
    });
    if (!res.ok) {
      toast("কর্মচারী যুক্ত হয়নি", "error");
      return;
    }
    toast("নতুন শিক্ষক/কর্মচারী যুক্ত হয়েছে!");
    setEmpOpen(false);
    load();
  };

  const leaveDecision = async (leaveId: string, status: "APPROVED" | "REJECTED") => {
    await fetch("/api/v1/hr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "leave_decision", leaveId, status }),
    });
    toast(status === "APPROVED" ? "ছুটি অনুমোদিত হয়েছে।" : "ছুটি প্রত্যাখ্যান করা হয়েছে।");
    load();
  };

  const runPayroll = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/hr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "run_payroll", month: payForm.month, festivalBonusPct: Number(payForm.festivalBonusPct) }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error?.message || "পেরোল তৈরি হয়নি", "error");
      return;
    }
    toast(`${payForm.month} মাসের পেরোল ও পে-স্লিপ তৈরি সম্পন্ন!`);
    setPayOpen(false);
    setTab("payroll");
    load();
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title={lang === "bn" ? "শিক্ষক, এইচআর ও পেরোল (Modules 10 & 11)" : "HR, Teachers & Payroll"}
        subtitle={lang === "bn" ? "শিক্ষক/কর্মচারী তালিকা, ছুটি অনুমোদন, উৎসব বোনাসসহ মাসিক বেতন ও প্রিন্টেবল পে-স্লিপ" : "Faculty directory, leave workflow, payroll runs with festival bonus & payslips"}
        actions={
          <>
            <button onClick={() => setPayOpen(true)} className="edu-btn-accent px-3.5 py-2 text-xs inline-flex items-center gap-1.5">
              <Briefcase className="h-4 w-4" /> পেরোল রান করুন
            </button>
            <button onClick={() => setEmpOpen(true)} className="edu-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
              <Plus className="h-4 w-4" /> নতুন শিক্ষক/স্টাফ
            </button>
          </>
        }
      />

      <div className="inline-flex rounded-xl border border-[#e2e9e5] bg-white p-1">
        {[
          { id: "employees" as const, bn: `শিক্ষক ও স্টাফ (${localizeDigits(employees.length, "bn")})` },
          { id: "leave" as const, bn: `ছুটির আবেদন (${localizeDigits(leaves.length, "bn")})` },
          { id: "payroll" as const, bn: "মাসিক পেরোল ও পে-স্লিপ" },
        ].map((item) => (
          <button key={item.id} onClick={() => setTab(item.id)} className={`rounded-lg px-4 py-2 text-xs font-bold ${tab === item.id ? "bg-[#0b6e4f] text-white" : "text-[#4a5e56]"}`}>
            {item.bn}
          </button>
        ))}
      </div>

      {tab === "employees" && (
        <div className="edu-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="edu-table w-full">
              <thead>
                <tr><th>কোড</th><th>নাম</th><th>পদবি ও বিভাগ</th><th>মোবাইল</th><th>মূল বেতন</th><th>নিট প্রাপ্য</th></tr>
              </thead>
              <tbody>
                {employees.map((e) => {
                  const net = Number(e.basicSalary) + Number(e.allowances) - Number(e.deductions);
                  return (
                    <tr key={e.id}>
                      <td className="font-mono text-xs font-bold text-[#064230]">{e.employeeCode}</td>
                      <td><p className="font-bold">{e.nameBn}</p><p className="text-xs text-[#6e827a]">{e.qualification || e.name}</p></td>
                      <td><p className="text-xs font-semibold">{e.designation}</p><p className="text-[11px] text-[#6e827a]">{e.department} • {e.category}</p></td>
                      <td className="text-xs">{e.phone}</td>
                      <td className="text-xs font-semibold">{formatBDT(e.basicSalary, lang)}</td>
                      <td className="font-bold text-[#0b6e4f]">{formatBDT(net, lang)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "leave" && (
        <div className="edu-card overflow-hidden">
          <table className="edu-table w-full">
            <thead>
              <tr><th>শিক্ষক/কর্মচারী</th><th>ধরন</th><th>তারিখ</th><th>দিন</th><th>কারণ</th><th>অবস্থা</th><th>সিদ্ধান্ত</th></tr>
            </thead>
            <tbody>
              {leaves.map((l) => (
                <tr key={l.id}>
                  <td><p className="font-bold">{l.employee.nameBn}</p><p className="text-xs text-[#6e827a]">{l.employee.designation}</p></td>
                  <td className="text-xs font-semibold">{l.leaveType}</td>
                  <td className="text-xs">{formatDateLocal(l.startDate, lang)} → {formatDateLocal(l.endDate, lang)}</td>
                  <td className="font-bold">{localizeDigits(l.days, lang)}</td>
                  <td className="text-xs">{l.reason}</td>
                  <td><StatusBadge status={l.status} /></td>
                  <td>
                    {l.status === "PENDING" ? (
                      <div className="flex gap-1.5">
                        <button onClick={() => leaveDecision(l.id, "APPROVED")} className="rounded bg-[#0b6e4f] p-1.5 text-white hover:bg-[#085a40]"><Check className="h-3.5 w-3.5" /></button>
                        <button onClick={() => leaveDecision(l.id, "REJECTED")} className="rounded bg-red-600 p-1.5 text-white hover:bg-red-700"><X className="h-3.5 w-3.5" /></button>
                      </div>
                    ) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "payroll" && (
        <div className="space-y-4">
          {runs.map((run) => (
            <div key={run.id} className="edu-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e9e5] bg-[#f8faf9] px-5 py-3.5">
                <div>
                  <h3 className="text-sm font-extrabold text-[#064230]">মাস: {run.month}</h3>
                  <p className="text-xs text-[#5c7068]">মোট গ্রস: {formatBDT(run.totalGross, lang)} • বোনাস: {formatBDT(run.bonusAmount, lang)} • নিট: <strong>{formatBDT(run.totalNet, lang)}</strong></p>
                </div>
                <StatusBadge status={run.status} />
              </div>
              <div className="overflow-x-auto">
                <table className="edu-table w-full">
                  <thead>
                    <tr><th>কর্মচারী</th><th>মূল বেতন</th><th>ভাতা</th><th>বোনাস</th><th>কর্তন</th><th>নিট বেতন</th><th>পে-স্লিপ</th></tr>
                  </thead>
                  <tbody>
                    {run.payslips.map((ps) => (
                      <tr key={ps.id}>
                        <td><p className="font-bold">{ps.employee.nameBn}</p><p className="text-xs text-[#6e827a]">{ps.employee.designation}</p></td>
                        <td>{formatBDT(ps.basic, lang)}</td>
                        <td>{formatBDT(ps.allowances, lang)}</td>
                        <td className="text-amber-700 font-semibold">{formatBDT(ps.bonus, lang)}</td>
                        <td className="text-red-600">{formatBDT(ps.deductions, lang)}</td>
                        <td className="font-extrabold text-[#0b6e4f]">{formatBDT(ps.netPay, lang)}</td>
                        <td><button onClick={() => setPayslip({ month: run.month, slip: ps })} className="rounded-lg bg-[#e6f4ef] px-2.5 py-1 text-xs font-bold text-[#0b6e4f]"><Printer className="mr-1 inline h-3.5 w-3.5" /> স্লিপ</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={empOpen} onClose={() => setEmpOpen(false)} title="নতুন শিক্ষক / কর্মচারী যুক্ত করুন">
        <form onSubmit={handleAddEmp} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">নাম (বাংলা)</label><input required className="edu-input" value={empForm.nameBn} onChange={(e) => setEmpForm({ ...empForm, nameBn: e.target.value })} /></div>
            <div><label className="edu-label">Full Name (EN)</label><input required className="edu-input" value={empForm.name} onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="edu-label">ক্যাটাগরি</label><select className="edu-input" value={empForm.category} onChange={(e) => setEmpForm({ ...empForm, category: e.target.value })}><option value="TEACHER">Teacher</option><option value="STAFF">Staff</option><option value="ADMIN">Admin</option></select></div>
            <div><label className="edu-label">পদবি</label><input required className="edu-input" value={empForm.designation} onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })} /></div>
            <div><label className="edu-label">মোবাইল</label><input required className="edu-input" value={empForm.phone} onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="edu-label">মূল বেতন</label><input type="number" required className="edu-input" value={empForm.basicSalary} onChange={(e) => setEmpForm({ ...empForm, basicSalary: e.target.value })} /></div>
            <div><label className="edu-label">ভাতা</label><input type="number" className="edu-input" value={empForm.allowances} onChange={(e) => setEmpForm({ ...empForm, allowances: e.target.value })} /></div>
            <div><label className="edu-label">কর্তন</label><input type="number" className="edu-input" value={empForm.deductions} onChange={(e) => setEmpForm({ ...empForm, deductions: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setEmpOpen(false)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button><button type="submit" className="edu-btn-primary px-5 py-2 text-xs">সংরক্ষণ</button></div>
        </form>
      </Modal>

      <Modal open={payOpen} onClose={() => setPayOpen(false)} title="মাসিক পেরোল তৈরি করুন">
        <form onSubmit={runPayroll} className="space-y-3">
          <div><label className="edu-label">মাস (YYYY-MM)</label><input required className="edu-input" value={payForm.month} onChange={(e) => setPayForm({ ...payForm, month: e.target.value })} /></div>
          <div><label className="edu-label">উৎসব বোনাস (%) — মূল বেতনের উপর</label><input type="number" min="0" max="100" className="edu-input" value={payForm.festivalBonusPct} onChange={(e) => setPayForm({ ...payForm, festivalBonusPct: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setPayOpen(false)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button><button type="submit" className="edu-btn-primary px-5 py-2 text-xs">পেরোল জেনারেট করুন</button></div>
        </form>
      </Modal>

      <Modal open={Boolean(payslip)} onClose={() => setPayslip(null)} title="বেতন স্লিপ (Payslip)" maxWidth="max-w-md">
        {payslip && (
          <div className="space-y-4">
            <div className="print-card rounded-2xl border-2 border-[#064230] p-5 bg-white">
              <p className="text-center text-lg font-extrabold text-[#064230]">EduNexa Salary Payslip</p>
              <p className="text-center text-xs text-[#5c7068]">মাস: {payslip.month}</p>
              <div className="my-4 space-y-2 text-sm">
                <div className="flex justify-between"><span>নাম:</span><strong>{payslip.slip.employee.nameBn}</strong></div>
                <div className="flex justify-between"><span>পদবি:</span><strong>{payslip.slip.employee.designation}</strong></div>
                <div className="border-t border-dashed border-[#c9d6cf] pt-2 flex justify-between"><span>মূল বেতন:</span><strong>{formatBDT(payslip.slip.basic, "bn")}</strong></div>
                <div className="flex justify-between"><span>ভাতা:</span><strong>{formatBDT(payslip.slip.allowances, "bn")}</strong></div>
                <div className="flex justify-between"><span>উৎসব বোনাস:</span><strong>{formatBDT(payslip.slip.bonus, "bn")}</strong></div>
                <div className="flex justify-between text-red-600"><span>কর্তন:</span><strong>-{formatBDT(payslip.slip.deductions, "bn")}</strong></div>
                <div className="border-t-2 border-[#064230] pt-2 flex justify-between text-base"><strong>নিট প্রদেয়:</strong><strong className="text-[#0b6e4f]">{formatBDT(payslip.slip.netPay, "bn")}</strong></div>
              </div>
            </div>
            <button onClick={() => window.print()} className="edu-btn-primary w-full py-2.5 text-xs no-print"><Printer className="mr-1.5 inline h-4 w-4" /> প্রিন্ট করুন</button>
          </div>
        )}
      </Modal>
    </div>
  );
}
