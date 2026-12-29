"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Building2, Layers, ShieldCheck, TrendingUp, Users } from "lucide-react";
import { useApp } from "@/components/providers";
import { LoadingState, PageHeader, StatCard, StatusBadge } from "@/components/ui";
import { formatBDT, formatDateLocal, localizeDigits } from "@/lib/utils";

interface TenantItem {
  id: string;
  slug: string;
  name: string;
  nameBn?: string;
  status: string;
  primaryDomain?: string;
  createdAt: string;
  subscriptions: Array<{ plan: { name: string; nameBn: string; monthlyPrice: string }; endsAt: string }>;
  _count: { students: number; employees: number; memberships: number };
}

export default function SaasAdminPage() {
  const { lang, toast } = useApp();
  const [stats, setStats] = useState({ totalTenants: 0, activeTenants: 0, trialTenants: 0, suspendedTenants: 0, totalStudents: 0, mrr: 0, arr: 0 });
  const [tenants, setTenants] = useState<TenantItem[]>([]);
  const [plans, setPlans] = useState<Array<{ id: string; code: string; nameBn: string; monthlyPrice: string; maxStudents: number }>>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/v1/saas")
      .then((r) => r.json())
      .then((j) => {
        if (j.error) setError(j.error.message);
        else if (j.data) {
          setStats(j.data.stats);
          setTenants(j.data.tenants);
          setPlans(j.data.plans);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleStatus = async (tenantId: string, status: string) => {
    const res = await fetch("/api/v1/saas", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenantId, status }),
    });
    if (!res.ok) return toast("আপডেট ব্যর্থ হয়েছে", "error");
    toast(`প্রতিষ্ঠানের অবস্থা ${status} করা হয়েছে।`);
    load();
  };

  if (loading) return <LoadingState />;
  if (error) {
    return (
      <div className="edu-card p-8 text-center">
        <ShieldCheck className="mx-auto h-10 w-10 text-red-600" />
        <h2 className="mt-2 text-lg font-bold text-[#10201a]">SaaS Super Admin Access Only</h2>
        <p className="mt-1 text-sm text-[#5c7068]">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={lang === "bn" ? "মাল্টি-প্রতিষ্ঠান SaaS কনসোল (Module 31)" : "SaaS Super Admin Console"}
        subtitle={lang === "bn" ? "সকল টেন্যান্ট প্রতিষ্ঠান, সাবস্ক্রিপশন প্ল্যান, MRR/ARR ও অ্যাক্টিভেশন নিয়ন্ত্রণ" : "Multi-tenant oversight, subscription plans, MRR/ARR & activation control"}
      />

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard label="মোট প্রতিষ্ঠান (Tenants)" value={localizeDigits(stats.totalTenants, lang)} sub={`সক্রিয়: ${localizeDigits(stats.activeTenants, lang)} • ট্রায়াল: ${localizeDigits(stats.trialTenants, lang)}`} icon={<Building2 className="h-5 w-5" />} tone="emerald" />
        <StatCard label="মোট শিক্ষার্থী" value={localizeDigits(stats.totalStudents, lang)} icon={<Users className="h-5 w-5" />} tone="sky" />
        <StatCard label="মাসিক আয় (MRR)" value={formatBDT(stats.mrr, lang)} icon={<TrendingUp className="h-5 w-5" />} tone="amber" />
        <StatCard label="বার্ষিক আয় (ARR)" value={formatBDT(stats.arr, lang)} icon={<Layers className="h-5 w-5" />} tone="emerald" />
      </div>

      <div className="edu-card overflow-hidden">
        <div className="border-b border-[#e2e9e5] px-5 py-3.5 text-sm font-bold text-[#064230]">নিবন্ধিত প্রতিষ্ঠানসমূহ</div>
        <div className="overflow-x-auto">
          <table className="edu-table w-full">
            <thead><tr><th>প্রতিষ্ঠান ও ডোমেইন</th><th>প্ল্যান</th><th>শিক্ষার্থী / স্টাফ</th><th>অবস্থা</th><th>মেয়াদ</th><th>নিয়ন্ত্রণ</th></tr></thead>
            <tbody>
              {tenants.map((t) => (
                <tr key={t.id}>
                  <td><p className="font-bold">{t.nameBn || t.name}</p><p className="font-mono text-[11px] text-[#6e827a]">{t.primaryDomain || `${t.slug}.edunexa.bd`}</p></td>
                  <td><span className="rounded bg-[#e6f4ef] px-2 py-0.5 text-xs font-bold text-[#0b6e4f]">{t.subscriptions[0]?.plan?.nameBn ?? "—"}</span></td>
                  <td className="text-xs font-semibold">{localizeDigits(t._count.students, lang)} / {localizeDigits(t._count.employees, lang)}</td>
                  <td><StatusBadge status={t.status} /></td>
                  <td className="text-xs">{formatDateLocal(t.subscriptions[0]?.endsAt, lang)}</td>
                  <td>
                    {t.status === "SUSPENDED" ? (
                      <button onClick={() => toggleStatus(t.id, "ACTIVE")} className="rounded-lg bg-[#0b6e4f] px-3 py-1 text-xs font-bold text-white">চালু করুন</button>
                    ) : (
                      <button onClick={() => toggleStatus(t.id, "SUSPENDED")} className="rounded-lg bg-red-50 px-3 py-1 text-xs font-bold text-red-700 hover:bg-red-100">স্থগিত</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        {plans.map((p) => (
          <div key={p.id} className="edu-card p-4">
            <p className="text-[11px] font-bold text-[#0b6e4f]">{p.code}</p>
            <h3 className="text-base font-bold text-[#10201a]">{p.nameBn}</h3>
            <p className="mt-1 text-xl font-extrabold text-[#064230]">{formatBDT(p.monthlyPrice, lang)}</p>
            <p className="text-xs text-[#6e827a]">সীমা: {localizeDigits(p.maxStudents, lang)} শিক্ষার্থী</p>
          </div>
        ))}
      </div>
    </div>
  );
}
