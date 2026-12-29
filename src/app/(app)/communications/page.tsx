"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Bell, Plus, Send } from "lucide-react";
import { useApp } from "@/components/providers";
import { LoadingState, Modal, PageHeader, StatusBadge } from "@/components/ui";
import { formatDateLocal } from "@/lib/utils";

interface NoticeItem {
  id: string;
  title: string;
  titleBn?: string;
  body: string;
  audience: string;
  isPinned: boolean;
  publishedBy?: string;
  publishedAt: string;
}

interface NotifItem {
  id: string;
  channel: string;
  recipient: string;
  message: string;
  status: string;
  createdAt: string;
}

export default function CommunicationsPage() {
  const { lang, toast } = useApp();
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [notifications, setNotifications] = useState<NotifItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalKind, setModalKind] = useState<"notice" | "sms" | null>(null);
  const [noticeForm, setNoticeForm] = useState({ title: "", titleBn: "", body: "", audience: "ALL", isPinned: false });
  const [smsForm, setSmsForm] = useState({ channel: "SMS", recipient: "017", message: "" });

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/v1/communications")
      .then((r) => r.json())
      .then((j) => {
        if (j.data) {
          setNotices(j.data.notices);
          setNotifications(j.data.notifications);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const submitNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/communications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "notice", ...noticeForm }),
    });
    if (!res.ok) return toast("নোটিশ প্রকাশ হয়নি", "error");
    toast("নোটিশ সফলভাবে প্রকাশিত হয়েছে!");
    setModalKind(null);
    setNoticeForm({ title: "", titleBn: "", body: "", audience: "ALL", isPinned: false });
    load();
  };

  const submitSms = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/communications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "sms", ...smsForm }),
    });
    if (!res.ok) return toast("SMS কিউতে যুক্ত হয়নি", "error");
    toast("বাংলা SMS নোটিফিকেশন কিউতে যুক্ত হয়েছে!");
    setModalKind(null);
    setSmsForm({ channel: "SMS", recipient: "017", message: "" });
    load();
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title={lang === "bn" ? "যোগাযোগ, নোটিশ ও বাংলা SMS (Module 20)" : "Notices & SMS Communication"}
        subtitle={lang === "bn" ? "প্রতিষ্ঠানের ডিজিটাল নোটিশ বোর্ড এবং অভিভাবকদের SMS/Email নোটিফিকেশন কিউ" : "Digital notice board & Bangla SMS notification queue"}
        actions={
          <>
            <button onClick={() => setModalKind("sms")} className="edu-btn-accent px-3.5 py-2 text-xs inline-flex items-center gap-1.5">
              <Send className="h-4 w-4" /> SMS পাঠান
            </button>
            <button onClick={() => setModalKind("notice")} className="edu-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
              <Plus className="h-4 w-4" /> নতুন নোটিশ
            </button>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <h2 className="text-sm font-bold text-[#064230] flex items-center gap-1.5"><Bell className="h-4 w-4 text-[#0b6e4f]" /> প্রকাশিত নোটিশ বোর্ড</h2>
          {notices.map((n) => (
            <div key={n.id} className="edu-card p-5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-bold text-[#10201a]">{n.titleBn || n.title}</h3>
                <span className="rounded bg-[#e6f4ef] px-2 py-0.5 text-[10px] font-bold text-[#0b6e4f]">{n.audience}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#4a5e56]">{n.body}</p>
              <p className="mt-3 text-[11px] text-[#6e827a]">{n.publishedBy || "অধ্যক্ষ"} • {formatDateLocal(n.publishedAt, lang)}</p>
            </div>
          ))}
        </div>

        <div className="space-y-3 lg:col-span-5">
          <h2 className="text-sm font-bold text-[#064230]">SMS / নোটিফিকেশন লগ</h2>
          <div className="edu-card divide-y divide-[#edf2ef]">
            {notifications.map((m) => (
              <div key={m.id} className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#064230]">{m.channel} → {m.recipient}</span>
                  <StatusBadge status={m.status} />
                </div>
                <p className="mt-1.5 text-xs text-[#4a5e56]">{m.message}</p>
                <p className="mt-1 text-[10px] text-[#73877f]">{formatDateLocal(m.createdAt, lang)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal open={modalKind === "notice"} onClose={() => setModalKind(null)} title="নতুন নোটিশ প্রকাশ করুন">
        <form onSubmit={submitNotice} className="space-y-3">
          <div><label className="edu-label">শিরোনাম (বাংলা)</label><input required className="edu-input" value={noticeForm.titleBn} onChange={(e) => setNoticeForm({ ...noticeForm, titleBn: e.target.value, title: noticeForm.title || e.target.value })} /></div>
          <div><label className="edu-label">বিস্তারিত বার্তা</label><textarea required rows={4} className="edu-input" value={noticeForm.body} onChange={(e) => setNoticeForm({ ...noticeForm, body: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">প্রাপক</label><select className="edu-input" value={noticeForm.audience} onChange={(e) => setNoticeForm({ ...noticeForm, audience: e.target.value })}><option value="ALL">সকল ব্যবহারকারী</option><option value="GUARDIANS">অভিভাবক</option><option value="STUDENTS">শিক্ষার্থী</option><option value="TEACHERS">শিক্ষক</option></select></div>
            <label className="flex items-center gap-2 pt-6 text-xs font-semibold"><input type="checkbox" checked={noticeForm.isPinned} onChange={(e) => setNoticeForm({ ...noticeForm, isPinned: e.target.checked })} /> শীর্ষে পিন করুন</label>
          </div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setModalKind(null)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button><button type="submit" className="edu-btn-primary px-5 py-2 text-xs">প্রকাশ</button></div>
        </form>
      </Modal>

      <Modal open={modalKind === "sms"} onClose={() => setModalKind(null)} title="বাংলা SMS কিউতে যুক্ত করুন">
        <form onSubmit={submitSms} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="edu-label">চ্যানেল</label><select className="edu-input" value={smsForm.channel} onChange={(e) => setSmsForm({ ...smsForm, channel: e.target.value })}><option value="SMS">SMS</option><option value="WHATSAPP">WhatsApp</option><option value="EMAIL">Email</option></select></div>
            <div><label className="edu-label">নম্বর / ইমেইল</label><input required className="edu-input" value={smsForm.recipient} onChange={(e) => setSmsForm({ ...smsForm, recipient: e.target.value })} /></div>
          </div>
          <div><label className="edu-label">বার্তা</label><textarea required rows={3} className="edu-input" value={smsForm.message} onChange={(e) => setSmsForm({ ...smsForm, message: e.target.value })} placeholder="সম্মানিত অভিভাবক..." /></div>
          <p className="text-[11px] text-[#6e827a]">নোট: গেটওয়ে API কনফিগার না থাকা পর্যন্ত বার্তাগুলো কিউতে সংরক্ষিত থাকে।</p>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setModalKind(null)} className="edu-btn-ghost px-4 py-2 text-xs">বাতিল</button><button type="submit" className="edu-btn-primary px-5 py-2 text-xs">পাঠান</button></div>
        </form>
      </Modal>
    </div>
  );
}
