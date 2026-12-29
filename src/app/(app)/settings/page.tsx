"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Building2, Save, ShieldCheck, Users } from "lucide-react";
import { useApp } from "@/components/providers";
import { LoadingState, PageHeader, StatusBadge } from "@/components/ui";
import { formatDateLocal } from "@/lib/utils";
import { getRoleLabel } from "@/lib/auth-labels";
import type { UserRole } from "@prisma/client";

function SettingsContent() {
  const { lang, toast } = useApp();
  const params = useSearchParams();
  const [tab, setTab] = useState<"profile" | "rbac" | "audit">(
    (params.get("tab") as "profile" | "rbac" | "audit") || "profile"
  );
  const [inst, setInst] = useState<{
    id: string; name: string; nameBn: string; type: string; eiin?: string; mpoCode?: string;
    boardName?: string; phone?: string; email?: string; addressBn?: string; principal?: string;
  } | null>(null);
  const [campuses, setCampuses] = useState<Array<{ id: string; nameBn: string; code: string; address?: string; isMain: boolean }>>([]);
  const [members, setMembers] = useState<Array<{ id: string; role: UserRole; user: { name: string; nameBn?: string; email: string } }>>([]);
  const [audits, setAudits] = useState<Array<{ id: string; action: string; entityType: string; createdAt: string; actor?: { name: string } | null }>>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/v1/settings")
      .then((r) => r.json())
      .then((j) => {
        if (j.data) {
          setInst(j.data.institution);
          setCampuses(j.data.campuses);
          setMembers(j.data.memberships);
          setAudits(j.data.auditEvents);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inst) return;
    const res = await fetch("/api/v1/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(inst),
    });
    if (!res.ok) return toast("আপডেট করার অনুমতি নেই বা ত্রুটি ঘটেছে", "error");
    toast("প্রতিষ্ঠানের তথ্য সফলভাবে হালনাগাদ হয়েছে!");
    load();
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title={lang === "bn" ? "প্রতিষ্ঠান, RBAC ও অডিট (Modules 01, 30 & 32)" : "Institution, RBAC & Audit Logs"}
        subtitle={lang === "bn" ? "প্রতিষ্ঠানের EIIN/MPO পরিচিতি, ক্যাম্পাস, ব্যবহারকারী রোল ও নিরাপত্তা অডিট লগ" : "Institution profile, campuses, role-based access & security audit trail"}
      />

      <div className="inline-flex rounded-xl border border-[#e2e9e5] bg-white p-1">
        <button onClick={() => setTab("profile")} className={`rounded-lg px-4 py-2 text-xs font-bold ${tab === "profile" ? "bg-[#0b6e4f] text-white" : "text-[#4a5e56]"}`}>
          <Building2 className="mr-1.5 inline h-3.5 w-3.5" /> প্রতিষ্ঠান ও ক্যাম্পাস
        </button>
        <button onClick={() => setTab("rbac")} className={`rounded-lg px-4 py-2 text-xs font-bold ${tab === "rbac" ? "bg-[#0b6e4f] text-white" : "text-[#4a5e56]"}`}>
          <Users className="mr-1.5 inline h-3.5 w-3.5" /> RBAC ব্যবহারকারী
        </button>
        <button onClick={() => setTab("audit")} className={`rounded-lg px-4 py-2 text-xs font-bold ${tab === "audit" ? "bg-[#0b6e4f] text-white" : "text-[#4a5e56]"}`}>
          <ShieldCheck className="mr-1.5 inline h-3.5 w-3.5" /> অডিট লগ
        </button>
      </div>

      {tab === "profile" && inst && (
        <div className="grid gap-5 lg:grid-cols-12">
          <form onSubmit={handleSave} className="edu-card p-6 space-y-4 lg:col-span-8">
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="edu-label">প্রতিষ্ঠানের নাম (বাংলা)</label><input className="edu-input" value={inst.nameBn} onChange={(e) => setInst({ ...inst, nameBn: e.target.value })} /></div>
              <div><label className="edu-label">Institution Name (EN)</label><input className="edu-input" value={inst.name} onChange={(e) => setInst({ ...inst, name: e.target.value })} /></div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="edu-label">ধরন</label><select className="edu-input" value={inst.type} onChange={(e) => setInst({ ...inst, type: e.target.value })}><option value="SCHOOL">School</option><option value="COLLEGE">College</option><option value="SCHOOL_AND_COLLEGE">School & College</option><option value="MADRASA">Madrasa</option></select></div>
              <div><label className="edu-label">EIIN নম্বর</label><input className="edu-input" value={inst.eiin || ""} onChange={(e) => setInst({ ...inst, eiin: e.target.value })} /></div>
              <div><label className="edu-label">MPO কোড</label><input className="edu-input" value={inst.mpoCode || ""} onChange={(e) => setInst({ ...inst, mpoCode: e.target.value })} /></div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="edu-label">অধ্যক্ষ / প্রধান শিক্ষক</label><input className="edu-input" value={inst.principal || ""} onChange={(e) => setInst({ ...inst, principal: e.target.value })} /></div>
              <div><label className="edu-label">বোর্ড</label><input className="edu-input" value={inst.boardName || ""} onChange={(e) => setInst({ ...inst, boardName: e.target.value })} /></div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="edu-label">ফোন</label><input className="edu-input" value={inst.phone || ""} onChange={(e) => setInst({ ...inst, phone: e.target.value })} /></div>
              <div><label className="edu-label">ঠিকানা</label><input className="edu-input" value={inst.addressBn || ""} onChange={(e) => setInst({ ...inst, addressBn: e.target.value })} /></div>
            </div>
            <button type="submit" className="edu-btn-primary px-5 py-2.5 text-xs inline-flex items-center gap-1.5"><Save className="h-4 w-4" /> সংরক্ষণ করুন</button>
          </form>

          <div className="edu-card p-5 lg:col-span-4 space-y-3">
            <h2 className="text-sm font-bold text-[#064230]">ক্যাম্পাস ও শাখা</h2>
            {campuses.map((c) => (
              <div key={c.id} className="rounded-xl border border-[#e2e9e5] bg-[#f9fcfa] p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-[#10201a]">{c.nameBn}</p>
                  {c.isMain && <StatusBadge status="ACTIVE" label="মূল" />}
                </div>
                <p className="text-xs text-[#6e827a]">{c.code} • {c.address}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "rbac" && (
        <div className="edu-card overflow-hidden">
          <table className="edu-table w-full">
            <thead><tr><th>ব্যবহারকারী</th><th>ইমেইল</th><th>রোল (RBAC)</th></tr></thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id}>
                  <td className="font-bold">{m.user.nameBn || m.user.name}</td>
                  <td className="text-xs">{m.user.email}</td>
                  <td><StatusBadge status="ACTIVE" label={getRoleLabel(m.role, lang)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "audit" && (
        <div className="edu-card overflow-hidden">
          <table className="edu-table w-full">
            <thead><tr><th>অ্যাকশন</th><th>এনটিটি</th><th>ব্যবহারকারী</th><th>সময়</th></tr></thead>
            <tbody>
              {audits.map((a) => (
                <tr key={a.id}>
                  <td className="font-mono text-xs font-bold text-[#064230]">{a.action}</td>
                  <td className="text-xs">{a.entityType}</td>
                  <td className="text-xs">{a.actor?.name || "System"}</td>
                  <td className="text-xs">{formatDateLocal(a.createdAt, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <SettingsContent />
    </Suspense>
  );
}
