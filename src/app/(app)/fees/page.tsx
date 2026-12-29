"use client";

import React, { useEffect, useState, useCallback } from "react";
import { CreditCard, Layers, Plus, Printer, Receipt } from "lucide-react";
import { useApp } from "@/components/providers";
import { LoadingState, Modal, PageHeader, StatCard, StatusBadge } from "@/components/ui";
import { formatBDT, formatDateLocal } from "@/lib/utils";

interface InvoiceItem {
  id: string;
  invoiceNo: string;
  title: string;
  titleBn?: string;
  billingMonth: string;
  totalAmount: string;
  paidAmount: string;
  dueAmount: string;
  status: string;
  dueDate: string;
  student: {
    id: string;
    name: string;
    nameBn: string;
    studentNumber: string;
    enrollments: Array<{ classLevel: { nameBn: string }; rollNo: number }>;
  };
}

interface PaymentItem {
  id: string;
  receiptNo: string;
  amount: string;
  method: string;
  transactionId?: string | null;
  paidAt: string;
  collectedBy?: string | null;
  student: { name: string; nameBn: string; studentNumber: string };
  invoice: { invoiceNo: string; titleBn?: string; title: string };
}

export default function FeesPage() {
  const { lang, toast } = useApp();
  const [totals, setTotals] = useState({ totalBilled: 0, totalCollected: 0, totalDue: 0 });
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [classes, setClasses] = useState<Array<{ id: string; nameBn: string; monthlyFee: string }>>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [tab, setTab] = useState<"invoices" | "receipts">("invoices");
  const [loading, setLoading] = useState(true);

  const [payInvoice, setPayInvoice] = useState<InvoiceItem | null>(null);
  const [payForm, setPayForm] = useState({ amount: "", method: "BKASH", transactionId: "", notes: "" });
  const [receipt, setReceipt] = useState<PaymentItem | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkForm, setBulkForm] = useState({ classLevelId: "", billingMonth: "2027-01", title: "জানুয়ারি ২০২৭ মাসিক বেতন", dueDate: "2027-01-31" });

  const load = useCallback(() => {
    setLoading(true);
    const qs = statusFilter ? `?status=${statusFilter}` : "";
    fetch(`/api/v1/fees${qs}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.data) {
          setTotals(j.data.totals);
          setInvoices(j.data.invoices);
          setPayments(j.data.payments);
          setClasses(j.data.classes);
          if (j.data.classes[0]) setBulkForm((f) => ({ ...f, classLevelId: f.classLevelId || j.data.classes[0].id }));
        }
      })
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(() => { load(); }, [load]);

  const handleCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payInvoice) return;
    const res = await fetch("/api/v1/fees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "collect_payment",
        invoiceId: payInvoice.id,
        amount: Number(payForm.amount),
        method: payForm.method,
        transactionId: payForm.transactionId,
        notes: payForm.notes,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error?.message || "পেমেন্ট ব্যর্থ হয়েছে", "error");
      return;
    }
    toast(`পেমেন্ট সফল! রসিদ: ${json.data.receiptNo} (অটো লেজার আপডেট)`);
    setPayInvoice(null);
    setReceipt(json.data);
    load();
  };

  const handleBulk = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/fees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "generate_bulk_invoices", ...bulkForm }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error?.message || "ব্যর্থ হয়েছে", "error");
      return;
    }
    toast(`${json.data.createdCount}টি নতুন ইনভয়েস তৈরি হয়েছে!`);
    setBulkOpen(false);
    load();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={lang === "bn" ? "ফি, বিলিং ও বিকাশ/নগদ পেমেন্ট (Modules 08 & 29)" : "Fees, Billing & Payments"}
        subtitle={lang === "bn" ? "স্বয়ংক্রিয় ইনভয়েস, আংশিক পেমেন্ট, ডিজিটাল রসিদ ও ডাবল-এন্ট্রি হিসাব পোস্টিং" : "Bulk invoicing, Cash/bKash/Nagad/Rocket payments, receipts & auto ledger"}
        actions={
          <button onClick={() => setBulkOpen(true)} className="edu-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
            <Plus className="h-4 w-4" /> বাল্ক ইনভয়েস তৈরি
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <StatCard label="মোট বিলকৃত ফি" value={formatBDT(totals.totalBilled, lang)} icon={<Layers className="h-5 w-5" />} tone="sky" />
        <StatCard label="মোট আদায়কৃত ফি" value={formatBDT(totals.totalCollected, lang)} icon={<CreditCard className="h-5 w-5" />} tone="emerald" />
        <StatCard label="মোট বকেয়া ফি" value={formatBDT(totals.totalDue, lang)} icon={<Receipt className="h-5 w-5" />} tone="amber" />
      </div>

      <div className="edu-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="inline-flex rounded-xl bg-[#f1f5f3] p-1">
          <button onClick={() => setTab("invoices")} className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${tab === "invoices" ? "bg-[#0b6e4f] text-white" : "text-[#4a5e56]"}`}>
            ইনভয়েস ও বকেয়া
          </button>
          <button onClick={() => setTab("receipts")} className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${tab === "receipts" ? "bg-[#0b6e4f] text-white" : "text-[#4a5e56]"}`}>
            আদায় ও রসিদসমূহ
          </button>
        </div>
        {tab === "invoices" && (
          <select className="edu-input w-44" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">সকল অবস্থা</option>
            <option value="UNPAID">বকেয়া (UNPAID)</option>
            <option value="PARTIAL">আংশিক (PARTIAL)</option>
            <option value="PAID">পরিশোধিত (PAID)</option>
          </select>
        )}
      </div>

      {loading ? (
        <LoadingState />
      ) : tab === "invoices" ? (
        <div className="edu-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="edu-table w-full">
              <thead>
                <tr><th>ইনভয়েস</th><th>শিক্ষার্থী</th><th>বিবরণ</th><th>মোট</th><th>পরিশোধ</th><th>বকেয়া</th><th>অবস্থা</th><th>কার্যক্রম</th></tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="font-mono text-xs font-bold text-[#064230]">{inv.invoiceNo}</td>
                    <td>
                      <p className="font-bold">{inv.student.nameBn}</p>
                      <p className="text-xs text-[#6e827a]">{inv.student.enrollments[0]?.classLevel?.nameBn} • {inv.student.studentNumber}</p>
                    </td>
                    <td className="text-xs">{inv.titleBn || inv.title}</td>
                    <td className="font-semibold">{formatBDT(inv.totalAmount, lang)}</td>
                    <td className="font-semibold text-emerald-700">{formatBDT(inv.paidAmount, lang)}</td>
                    <td className={`font-bold ${Number(inv.dueAmount) > 0 ? "text-red-600" : "text-[#6e827a]"}`}>{formatBDT(inv.dueAmount, lang)}</td>
                    <td><StatusBadge status={inv.status} /></td>
                    <td>
                      {Number(inv.dueAmount) > 0 ? (
                        <button
                          onClick={() => {
                            setPayInvoice(inv);
                            setPayForm({ amount: String(Number(inv.dueAmount)), method: "BKASH", transactionId: "", notes: "" });
                          }}
                          className="rounded-lg bg-[#0b6e4f] px-3 py-1 text-xs font-bold text-white hover:bg-[#085a40]"
                        >
                          ফি সংগ্রহ
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-700">সম্পন্ন ✓</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="edu-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="edu-table w-full">
              <thead>
                <tr><th>রসিদ নং</th><th>শিক্ষার্থী</th><th>ইনভয়েস</th><th>পদ্ধতি</th><th>পরিমাণ</th><th>তারিখ</th><th>প্রিন্ট</th></tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="font-mono text-xs font-bold text-[#064230]">{p.receiptNo}</td>
                    <td><p className="font-bold">{p.student.nameBn}</p><p className="text-xs text-[#6e827a]">{p.student.studentNumber}</p></td>
                    <td className="text-xs">{p.invoice.invoiceNo}</td>
                    <td>
                      <span className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-bold text-amber-900">{p.method}</span>
                      {p.transactionId && <p className="font-mono text-[10px] text-[#6e827a]">{p.transactionId}</p>}
                    </td>
                    <td className="font-extrabold text-[#0b6e4f]">{formatBDT(p.amount, lang)}</td>
                    <td className="text-xs">{formatDateLocal(p.paidAt, lang)}</td>
                    <td>
                      <button onClick={() => setReceipt(p)} className="rounded-lg bg-[#e6f4ef] px-2.5 py-1 text-xs font-bold text-[#0b6e4f]">
                        <Printer className="mr-1 inline h-3.5 w-3.5" /> রসিদ
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Collect Payment Modal */}
      <Modal open={Boolean(payInvoice)} onClose={() => setPayInvoice(null)} title="ফি সংগ্রহ ও মানি রসিদ">
        {payInvoice && (
          <form onSubmit={handleCollect} className="space-y-3.5">
            <div className="rounded-xl bg-[#f4f7f5] p-3 text-xs">
              <p className="font-bold text-[#064230]">{payInvoice.student.nameBn} ({payInvoice.invoiceNo})</p>
              <p className="mt-1">মোট বকেয়া: <strong className="text-red-600">{formatBDT(payInvoice.dueAmount, lang)}</strong></p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="edu-label">পেমেন্টের পরিমাণ (৳)</label><input required type="number" step="0.01" max={Number(payInvoice.dueAmount)} className="edu-input" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} /></div>
              <div><label className="edu-label">পেমেন্ট মাধ্যম</label><select className="edu-input" value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}><option value="BKASH">bKash</option><option value="NAGAD">Nagad</option><option value="ROCKET">Rocket</option><option value="CASH">Cash (নগদ)</option><option value="BANK">Bank Transfer</option><option value="CARD">Card</option></select></div>
            </div>
            <div><label className="edu-label">TrxID / রেফারেন্স (ঐচ্ছিক)</label><input className="edu-input" placeholder="e.g. BK982341" value={payForm.transactionId} onChange={(e) => setPayForm({ ...payForm, transactionId: e.target.value })} /></div>
            <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setPayInvoice(null)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button><button type="submit" className="edu-btn-primary px-5 py-2 text-xs">নিশ্চিত ও রসিদ তৈরি</button></div>
          </form>
        )}
      </Modal>

      {/* Bulk Invoice Modal */}
      <Modal open={bulkOpen} onClose={() => setBulkOpen(false)} title="শ্রেণিভিত্তিক বাল্ক ইনভয়েস তৈরি">
        <form onSubmit={handleBulk} className="space-y-3">
          <div><label className="edu-label">শ্রেণি</label><select className="edu-input" value={bulkForm.classLevelId} onChange={(e) => setBulkForm({ ...bulkForm, classLevelId: e.target.value })}>{classes.map((c) => <option key={c.id} value={c.id}>{c.nameBn} — {formatBDT(c.monthlyFee, lang)}</option>)}</select></div>
          <div><label className="edu-label">বিলের শিরোনাম</label><input required className="edu-input" value={bulkForm.title} onChange={(e) => setBulkForm({ ...bulkForm, title: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">মাস (YYYY-MM)</label><input required className="edu-input" value={bulkForm.billingMonth} onChange={(e) => setBulkForm({ ...bulkForm, billingMonth: e.target.value })} /></div>
            <div><label className="edu-label">শেষ তারিখ</label><input type="date" required className="edu-input" value={bulkForm.dueDate} onChange={(e) => setBulkForm({ ...bulkForm, dueDate: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setBulkOpen(false)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button><button type="submit" className="edu-btn-primary px-5 py-2 text-xs">তৈরি করুন</button></div>
        </form>
      </Modal>

      {/* Printable Money Receipt */}
      <Modal open={Boolean(receipt)} onClose={() => setReceipt(null)} title="ডিজিটাল মানি রসিদ" maxWidth="max-w-md">
        {receipt && (
          <div className="space-y-4">
            <div className="print-card rounded-2xl border-2 border-[#0b6e4f] p-5 bg-white">
              <div className="border-b border-dashed border-[#c9d6cf] pb-3 text-center">
                <p className="text-lg font-extrabold text-[#064230]">EduNexa Smart Receipt</p>
                <p className="text-xs font-semibold text-[#0b6e4f]">রসিদ নং: {receipt.receiptNo}</p>
              </div>
              <div className="my-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-[#6e827a]">শিক্ষার্থী:</span><strong>{receipt.student.nameBn}</strong></div>
                <div className="flex justify-between"><span className="text-[#6e827a]">আইডি:</span><strong className="font-mono text-xs">{receipt.student.studentNumber}</strong></div>
                <div className="flex justify-between"><span className="text-[#6e827a]">ইনভয়েস:</span><strong>{receipt.invoice.invoiceNo}</strong></div>
                <div className="flex justify-between"><span className="text-[#6e827a]">মাধ্যম:</span><strong>{receipt.method} {receipt.transactionId ? `(${receipt.transactionId})` : ""}</strong></div>
                <div className="flex justify-between"><span className="text-[#6e827a]">তারিখ:</span><strong>{formatDateLocal(receipt.paidAt, "bn")}</strong></div>
                <div className="mt-3 flex justify-between border-t border-dashed border-[#c9d6cf] pt-3 text-base">
                  <span className="font-bold">মোট প্রাপ্ত টাকা:</span>
                  <strong className="text-[#0b6e4f]">{formatBDT(receipt.amount, "bn")}</strong>
                </div>
              </div>
              <p className="text-center text-[10px] text-[#6e827a]">এই রসিদটি কম্পিউটার জেনারেটেড এবং স্বয়ংক্রিয়ভাবে হিসাব লেজারে পোস্ট হয়েছে।</p>
            </div>
            <button onClick={() => window.print()} className="edu-btn-primary w-full py-2.5 text-xs inline-flex items-center justify-center gap-2 no-print">
              <Printer className="h-4 w-4" /> রসিদ প্রিন্ট করুন
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
