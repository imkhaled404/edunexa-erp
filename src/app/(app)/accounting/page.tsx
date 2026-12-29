"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Landmark, Plus, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { useApp } from "@/components/providers";
import { LoadingState, Modal, PageHeader, StatCard } from "@/components/ui";
import { formatBDT, formatDateLocal } from "@/lib/utils";

interface AccountItem {
  id: string;
  code: string;
  name: string;
  nameBn: string;
  type: string;
  balance: string;
}

interface JournalItem {
  id: string;
  voucherNo: string;
  type: string;
  date: string;
  description: string;
  totalAmount: string;
  createdBy?: string;
  lines: Array<{ debit: string; credit: string; account: { code: string; nameBn: string } }>;
}

export default function AccountingPage() {
  const { lang, toast } = useApp();
  const [summary, setSummary] = useState({ totalAssets: 0, totalIncome: 0, totalExpense: 0, netSurplus: 0 });
  const [accounts, setAccounts] = useState<AccountItem[]>([]);
  const [entries, setEntries] = useState<JournalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    type: "PAYMENT",
    date: new Date().toISOString().slice(0, 10),
    description: "",
    debitAccountId: "",
    creditAccountId: "",
    amount: "",
  });

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/v1/accounting")
      .then((r) => r.json())
      .then((j) => {
        if (j.data) {
          setSummary(j.data.summary);
          setAccounts(j.data.accounts);
          setEntries(j.data.entries);
          if (j.data.accounts.length >= 2) {
            setForm((f) => ({
              ...f,
              debitAccountId: f.debitAccountId || j.data.accounts[4]?.id || j.data.accounts[0].id,
              creditAccountId: f.creditAccountId || j.data.accounts[0].id,
            }));
          }
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/accounting", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, amount: Number(form.amount) }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error?.message || "ভাউচার পোস্ট হয়নি", "error");
      return;
    }
    toast(`ভাউচার ${json.data.voucherNo} সফলভাবে লেজারে পোস্ট হয়েছে!`);
    setOpen(false);
    setForm({ ...form, description: "", amount: "" });
    load();
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title={lang === "bn" ? "হিসাবরক্ষণ ও অর্থ (Module 09)" : "Accounting & Finance"}
        subtitle={lang === "bn" ? "চার্ট অব অ্যাকাউন্টস, ডাবল-এন্ট্রি ভাউচার, জেনারেল লেজার ও আয়-ব্যয় বিবরণী" : "Chart of Accounts, double-entry vouchers, general ledger & trial balance"}
        actions={
          <button onClick={() => setOpen(true)} className="edu-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
            <Plus className="h-4 w-4" /> নতুন ভাউচার
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard label="মোট সম্পদ (Assets)" value={formatBDT(summary.totalAssets, lang)} icon={<Landmark className="h-5 w-5" />} tone="sky" />
        <StatCard label="মোট আয় (Income)" value={formatBDT(summary.totalIncome, lang)} icon={<TrendingUp className="h-5 w-5" />} tone="emerald" />
        <StatCard label="মোট ব্যয় (Expense)" value={formatBDT(summary.totalExpense, lang)} icon={<TrendingDown className="h-5 w-5" />} tone="rose" />
        <StatCard label="নিট উদ্বৃত্ত (Surplus)" value={formatBDT(summary.netSurplus, lang)} icon={<Wallet className="h-5 w-5" />} tone="amber" />
      </div>

      {/* Chart of Accounts */}
      <div className="edu-card overflow-hidden">
        <div className="border-b border-[#e2e9e5] px-5 py-3.5">
          <h2 className="text-sm font-bold text-[#064230]">চার্ট অব অ্যাকাউন্টস (Chart of Accounts)</h2>
        </div>
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((a) => (
            <div key={a.id} className="flex items-center justify-between rounded-xl border border-[#e2e9e5] bg-[#f9fcfa] p-3.5">
              <div>
                <p className="font-mono text-[11px] font-bold text-[#0b6e4f]">{a.code} • {a.type}</p>
                <p className="text-sm font-bold text-[#10201a]">{a.nameBn}</p>
                <p className="text-xs text-[#6e827a]">{a.name}</p>
              </div>
              <p className="text-sm font-extrabold text-[#064230]">{formatBDT(a.balance, lang)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Journal Ledger */}
      <div className="edu-card overflow-hidden">
        <div className="border-b border-[#e2e9e5] px-5 py-3.5">
          <h2 className="text-sm font-bold text-[#064230]">সাম্প্রতিক ভাউচার ও জেনারেল লেজার</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="edu-table w-full">
            <thead>
              <tr><th>ভাউচার নং</th><th>ধরন</th><th>তারিখ</th><th>বিবরণ</th><th>ডেবিট / ক্রেডিট</th><th>পরিমাণ</th></tr>
            </thead>
            <tbody>
              {entries.map((je) => (
                <tr key={je.id}>
                  <td className="font-mono text-xs font-bold text-[#064230]">{je.voucherNo}</td>
                  <td><span className="rounded bg-[#e6f4ef] px-2 py-0.5 text-[10px] font-bold text-[#0b6e4f]">{je.type}</span></td>
                  <td className="text-xs">{formatDateLocal(je.date, lang)}</td>
                  <td className="text-xs font-medium">{je.description}</td>
                  <td className="text-[11px] text-[#4a5e56]">
                    {je.lines.map((l, idx) => (
                      <div key={idx}>
                        {l.account.nameBn}: {Number(l.debit) > 0 ? `Dr ${formatBDT(l.debit, lang)}` : `Cr ${formatBDT(l.credit, lang)}`}
                      </div>
                    ))}
                  </td>
                  <td className="font-extrabold text-[#064230]">{formatBDT(je.totalAmount, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="নতুন ডাবল-এন্ট্রি ভাউচার পোস্ট করুন">
        <form onSubmit={handlePost} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">ভাউচারের ধরন</label><select className="edu-input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="PAYMENT">Payment Voucher (ব্যয়)</option><option value="RECEIPT">Receipt Voucher (আয়)</option><option value="JOURNAL">Journal Voucher</option><option value="CONTRA">Contra Voucher</option></select></div>
            <div><label className="edu-label">তারিখ</label><input type="date" required className="edu-input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">ডেবিট হিসাব (Dr)</label><select className="edu-input" value={form.debitAccountId} onChange={(e) => setForm({ ...form, debitAccountId: e.target.value })}>{accounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.nameBn}</option>)}</select></div>
            <div><label className="edu-label">ক্রেডিট হিসাব (Cr)</label><select className="edu-input" value={form.creditAccountId} onChange={(e) => setForm({ ...form, creditAccountId: e.target.value })}>{accounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.nameBn}</option>)}</select></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">টাকার পরিমাণ (৳)</label><input required type="number" step="0.01" className="edu-input" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
            <div><label className="edu-label">বিবরণ</label><input required className="edu-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="যেমন: ইন্টারনেট বিল পরিশোধ" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setOpen(false)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button><button type="submit" className="edu-btn-primary px-5 py-2 text-xs">ভাউচার পোস্ট করুন</button></div>
        </form>
      </Modal>
    </div>
  );
}
