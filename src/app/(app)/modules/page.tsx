"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Book, FileCheck2, Grid3x3, Plus, Printer, QrCode, RotateCcw } from "lucide-react";
import { useApp } from "@/components/providers";
import { ERP_MODULES } from "@/lib/modules-catalog";
import { LoadingState, Modal, PageHeader, StatusBadge } from "@/components/ui";
import { formatBDT, formatDateLocal, localizeDigits } from "@/lib/utils";

function ModulesContent() {
  const { lang, toast } = useApp();
  const params = useSearchParams();
  const [tab, setTab] = useState<"map" | "library" | "certificates">(
    (params.get("tab") as "map" | "library" | "certificates") || "map"
  );
  const [books, setBooks] = useState<Array<{ id: string; title: string; author: string; isbn?: string; totalCopies: number; available: number }>>([]);
  const [loans, setLoans] = useState<Array<{ id: string; dueDate: string; returnedAt: string | null; fineAmount: string; book: { title: string }; student: { nameBn: string } }>>([]);
  const [certs, setCerts] = useState<Array<{ id: string; serialNo: string; verifyCode: string; type: string; issuedAt: string; remarks?: string; student: { name: string; nameBn: string; studentNumber: string } }>>([]);
  const [students, setStudents] = useState<Array<{ id: string; nameBn: string; studentNumber: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<"book" | "issue" | "cert" | null>(null);
  const [printCert, setPrintCert] = useState<typeof certs[0] | null>(null);

  const [bookForm, setBookForm] = useState({ title: "", author: "", isbn: "", totalCopies: "5" });
  const [issueForm, setIssueForm] = useState({ bookId: "", studentId: "", dueDate: new Date(Date.now() + 86400000 * 14).toISOString().slice(0, 10) });
  const [certForm, setCertForm] = useState({ studentId: "", type: "TESTIMONIAL", remarks: "" });

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/v1/modules")
      .then((r) => r.json())
      .then((j) => {
        if (j.data) {
          setBooks(j.data.books);
          setLoans(j.data.loans);
          setCerts(j.data.certificates);
          setStudents(j.data.students);
          if (j.data.books[0]) setIssueForm((f) => ({ ...f, bookId: f.bookId || j.data.books[0].id }));
          if (j.data.students[0]) {
            setIssueForm((f) => ({ ...f, studentId: f.studentId || j.data.students[0].id }));
            setCertForm((f) => ({ ...f, studentId: f.studentId || j.data.students[0].id }));
          }
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const submitAction = async (e: React.FormEvent, payload: Record<string, unknown>) => {
    e.preventDefault();
    const res = await fetch("/api/v1/modules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) return toast(json.error?.message || "ব্যর্থ হয়েছে", "error");
    toast("সফলভাবে সম্পন্ন হয়েছে!");
    setModal(null);
    load();
  };

  const returnBook = async (loanId: string) => {
    await fetch("/api/v1/modules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "return_book", loanId }),
    });
    toast("বই সফলভাবে ফেরত নেওয়া হয়েছে!");
    load();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={lang === "bn" ? "৩২ মডিউল ইকোসিস্টেম হাব" : "32-Module Ecosystem Hub"}
        subtitle={lang === "bn" ? "সব মডিউলের স্ট্যাটাস, লাইব্রেরি ব্যবস্থাপনা (Module 16) ও QR সনদ ইস্যু (Module 23)" : "Full 32-module roadmap plus live Library & QR Certificate issuance"}
      />

      <div className="inline-flex flex-wrap rounded-xl border border-[#e2e9e5] bg-white p-1">
        <button onClick={() => setTab("map")} className={`rounded-lg px-4 py-2 text-xs font-bold ${tab === "map" ? "bg-[#0b6e4f] text-white" : "text-[#4a5e56]"}`}>
          <Grid3x3 className="mr-1.5 inline h-3.5 w-3.5" /> ৩২ মডিউল ম্যাপ
        </button>
        <button onClick={() => setTab("library")} className={`rounded-lg px-4 py-2 text-xs font-bold ${tab === "library" ? "bg-[#0b6e4f] text-white" : "text-[#4a5e56]"}`}>
          <Book className="mr-1.5 inline h-3.5 w-3.5" /> লাইব্রেরি (Module 16)
        </button>
        <button onClick={() => setTab("certificates")} className={`rounded-lg px-4 py-2 text-xs font-bold ${tab === "certificates" ? "bg-[#0b6e4f] text-white" : "text-[#4a5e56]"}`}>
          <FileCheck2 className="mr-1.5 inline h-3.5 w-3.5" /> সনদ ও QR যাচাই (Module 23)
        </button>
      </div>

      {tab === "map" && (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {ERP_MODULES.map((m) => (
            <Link key={m.no} href={m.href} className="edu-card edu-card-hover p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-extrabold text-[#0b6e4f]">#{m.no}</span>
                  <StatusBadge status={m.status} label={m.status === "LIVE" ? "LIVE" : m.status === "ACTIVE_DEMO" ? "DEMO" : "ROADMAP"} />
                </div>
                <h3 className="mt-2 text-sm font-bold text-[#10201a]">{lang === "bn" ? m.titleBn : m.titleEn}</h3>
                <p className="mt-1 text-xs text-[#5c7068]">{lang === "bn" ? m.descBn : m.descEn}</p>
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-[#0b6e4f]">
                <span>{m.category}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </Link>
          ))}
        </div>
      )}

      {tab === "library" && (loading ? <LoadingState /> : (
        <div className="space-y-4">
          <div className="flex justify-end gap-2">
            <button onClick={() => setModal("issue")} className="edu-btn-accent px-3.5 py-2 text-xs">বই ইস্যু করুন</button>
            <button onClick={() => setModal("book")} className="edu-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"><Plus className="h-4 w-4" /> নতুন বই</button>
          </div>
          <div className="edu-card overflow-hidden">
            <table className="edu-table w-full">
              <thead><tr><th>বইয়ের নাম</th><th>লেখক</th><th>ISBN</th><th>মোট কপি</th><th>উপলব্ধ</th></tr></thead>
              <tbody>
                {books.map((b) => (
                  <tr key={b.id}>
                    <td className="font-bold">{b.title}</td>
                    <td className="text-xs">{b.author}</td>
                    <td className="font-mono text-xs">{b.isbn || "—"}</td>
                    <td>{localizeDigits(b.totalCopies, lang)}</td>
                    <td className="font-bold text-[#0b6e4f]">{localizeDigits(b.available, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="edu-card overflow-hidden">
            <div className="border-b border-[#e2e9e5] px-5 py-3 text-sm font-bold text-[#064230]">ইস্যুকৃত বই ও রিটার্ন</div>
            <table className="edu-table w-full">
              <thead><tr><th>শিক্ষার্থী</th><th>বই</th><th>ফেরতের তারিখ</th><th>জরিমানা</th><th>অবস্থা</th></tr></thead>
              <tbody>
                {loans.map((l) => (
                  <tr key={l.id}>
                    <td className="font-bold">{l.student.nameBn}</td>
                    <td className="text-xs">{l.book.title}</td>
                    <td className="text-xs">{formatDateLocal(l.dueDate, lang)}</td>
                    <td className="text-xs">{formatBDT(l.fineAmount, lang)}</td>
                    <td>
                      {l.returnedAt ? (
                        <StatusBadge status="PAID" label="ফেরত প্রাপ্ত" />
                      ) : (
                        <button onClick={() => returnBook(l.id)} className="rounded-lg bg-[#e6f4ef] px-2.5 py-1 text-xs font-bold text-[#0b6e4f]">
                          <RotateCcw className="mr-1 inline h-3.5 w-3.5" /> রিটার্ন
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {tab === "certificates" && (loading ? <LoadingState /> : (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <Link href="/apply" target="_blank" className="text-xs font-semibold text-[#0b6e4f] hover:underline">পাবলিক QR ভেরিফিকেশন পোর্টাল ↗</Link>
            <button onClick={() => setModal("cert")} className="edu-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"><Plus className="h-4 w-4" /> নতুন সনদ ইস্যু করুন</button>
          </div>
          <div className="edu-card overflow-hidden">
            <table className="edu-table w-full">
              <thead><tr><th>সিরিয়াল নং</th><th>শিক্ষার্থী</th><th>সনদের ধরন</th><th>QR ভেরিফাই কোড</th><th>তারিখ</th><th>প্রিন্ট</th></tr></thead>
              <tbody>
                {certs.map((c) => (
                  <tr key={c.id}>
                    <td className="font-mono text-xs font-bold">{c.serialNo}</td>
                    <td><p className="font-bold">{c.student.nameBn}</p><p className="text-xs text-[#6e827a]">{c.student.studentNumber}</p></td>
                    <td><StatusBadge status="LIVE" label={c.type} /></td>
                    <td className="font-mono text-xs font-bold text-[#0b6e4f]">{c.verifyCode}</td>
                    <td className="text-xs">{formatDateLocal(c.issuedAt, lang)}</td>
                    <td><button onClick={() => setPrintCert(c)} className="rounded-lg bg-[#fef3c7] px-2.5 py-1 text-xs font-bold text-amber-950"><Printer className="mr-1 inline h-3.5 w-3.5" /> প্রিন্ট</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      <Modal open={modal === "book"} onClose={() => setModal(null)} title="নতুন বই যুক্ত করুন">
        <form onSubmit={(e) => submitAction(e, { action: "add_book", ...bookForm, totalCopies: Number(bookForm.totalCopies) })} className="space-y-3">
          <div><label className="edu-label">বইয়ের নাম</label><input required className="edu-input" value={bookForm.title} onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">লেখক</label><input required className="edu-input" value={bookForm.author} onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })} /></div>
            <div><label className="edu-label">কপি সংখ্যা</label><input type="number" min="1" className="edu-input" value={bookForm.totalCopies} onChange={(e) => setBookForm({ ...bookForm, totalCopies: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setModal(null)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button><button type="submit" className="edu-btn-primary px-5 py-2 text-xs">সংরক্ষণ</button></div>
        </form>
      </Modal>

      <Modal open={modal === "issue"} onClose={() => setModal(null)} title="শিক্ষার্থীকে বই ইস্যু করুন">
        <form onSubmit={(e) => submitAction(e, { action: "issue_book", ...issueForm })} className="space-y-3">
          <div><label className="edu-label">বই</label><select className="edu-input" value={issueForm.bookId} onChange={(e) => setIssueForm({ ...issueForm, bookId: e.target.value })}>{books.map((b) => <option key={b.id} value={b.id}>{b.title} ({b.available} available)</option>)}</select></div>
          <div><label className="edu-label">শিক্ষার্থী</label><select className="edu-input" value={issueForm.studentId} onChange={(e) => setIssueForm({ ...issueForm, studentId: e.target.value })}>{students.map((s) => <option key={s.id} value={s.id}>{s.nameBn} ({s.studentNumber})</option>)}</select></div>
          <div><label className="edu-label">ফেরতের তারিখ</label><input type="date" className="edu-input" value={issueForm.dueDate} onChange={(e) => setIssueForm({ ...issueForm, dueDate: e.target.value })} /></div>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setModal(null)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button><button type="submit" className="edu-btn-primary px-5 py-2 text-xs">ইস্যু করুন</button></div>
        </form>
      </Modal>

      <Modal open={modal === "cert"} onClose={() => setModal(null)} title="নতুন ডিজিটাল সনদ ইস্যু করুন">
        <form onSubmit={(e) => submitAction(e, { action: "issue_certificate", ...certForm })} className="space-y-3">
          <div><label className="edu-label">শিক্ষার্থী</label><select className="edu-input" value={certForm.studentId} onChange={(e) => setCertForm({ ...certForm, studentId: e.target.value })}>{students.map((s) => <option key={s.id} value={s.id}>{s.nameBn} ({s.studentNumber})</option>)}</select></div>
          <div><label className="edu-label">সনদের ধরন</label><select className="edu-input" value={certForm.type} onChange={(e) => setCertForm({ ...certForm, type: e.target.value })}><option value="TESTIMONIAL">প্রশংসাপত্র (Testimonial)</option><option value="BONAFIDE">অধ্যয়ন সনদ (Bonafide)</option><option value="CHARACTER">চারিত্রিক সনদ (Character)</option><option value="TRANSFER">ছাড়পত্র (Transfer Certificate)</option></select></div>
          <div><label className="edu-label">মন্তব্য</label><input className="edu-input" value={certForm.remarks} onChange={(e) => setCertForm({ ...certForm, remarks: e.target.value })} /></div>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setModal(null)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button><button type="submit" className="edu-btn-primary px-5 py-2 text-xs">ইস্যু করুন</button></div>
        </form>
      </Modal>

      <Modal open={Boolean(printCert)} onClose={() => setPrintCert(null)} title="ডিজিটাল সনদপত্র (QR Verified)" maxWidth="max-w-xl">
        {printCert && (
          <div className="space-y-4">
            <div className="print-card rounded-2xl border-4 border-double border-[#064230] p-7 text-center bg-white">
              <p className="text-xs font-bold uppercase tracking-widest text-[#0b6e4f]">EduNexa Verified Certificate</p>
              <h3 className="mt-2 text-2xl font-extrabold text-[#064230]">{printCert.type} CERTIFICATE</h3>
              <p className="mt-4 text-sm leading-relaxed text-[#2d423a]">
                এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, <strong>{printCert.student.nameBn} ({printCert.student.name})</strong>, আইডি নং <strong>{printCert.student.studentNumber}</strong>, অত্র প্রতিষ্ঠানের একজন নিয়মিত শিক্ষার্থী। {printCert.remarks}
              </p>
              <div className="mt-6 flex items-center justify-center gap-3 rounded-xl border border-dashed border-[#0b6e4f]/50 bg-[#f9fcfa] p-3">
                <QrCode className="h-14 w-14 text-[#064230]" />
                <div className="text-left text-xs">
                  <p className="font-bold text-[#0b6e4f]">QR Verification Code</p>
                  <p className="font-mono text-sm font-extrabold">{printCert.verifyCode}</p>
                  <p className="text-[10px] text-[#6e827a]">Serial: {printCert.serialNo}</p>
                </div>
              </div>
            </div>
            <button onClick={() => window.print()} className="edu-btn-primary w-full py-2.5 text-xs no-print"><Printer className="mr-1.5 inline h-4 w-4" /> প্রিন্ট করুন</button>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function ModulesPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <ModulesContent />
    </Suspense>
  );
}
