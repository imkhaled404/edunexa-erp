"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Gift,
  Globe,
  Layers,
  UserCheck,
} from "lucide-react";
import { useApp } from "@/components/providers";

const INST_TYPES = [
  { id: "KINDERGARTEN", bn: "কিন্ডারগার্টেন", hint: "প্লে – ৫ম শ্রেণি" },
  { id: "SCHOOL", bn: "স্কুল", hint: "৬ষ্ঠ – ১০ম শ্রেণি" },
  { id: "COLLEGE", bn: "কলেজ", hint: "একাদশ – দ্বাদশ" },
  { id: "SCHOOL_AND_COLLEGE", bn: "স্কুল ও কলেজ", hint: "৬ষ্ঠ – দ্বাদশ" },
  { id: "MADRASA", bn: "মাদ্রাসা (আলিয়া)", hint: "ইবতেদায়ী, দাখিল, আলিম" },
  { id: "QAWMI_MADRASA", bn: "কওমি / হিফজ মাদ্রাসা", hint: "নূরানী, নাজেরা, হিফজ, কিতাব" },
];

const PLANS = [
  { code: "STARTER", label: "৫০ জন পর্যন্ত — ৳৩০০/মাস · ৳৩,০০০/বছর", sub: "Starter" },
  { code: "MADRASA", label: "মাদ্রাসা স্পেশাল (৫০০ জন) — ৳৯০০/মাস · ৳৯,০০০/বছর", sub: "Madrasa" },
  { code: "STANDARD", label: "৩৫০ জন পর্যন্ত — ৳১,২০০/মাস · ৳১২,০০০/বছর", sub: "Standard" },
  { code: "PROFESSIONAL", label: "১,২০০ জন পর্যন্ত — ৳২,৫০০/মাস · ৳২৫,০০০/বছর", sub: "Professional" },
  { code: "ENTERPRISE", label: "মাল্টি-ক্যাম্পাস (১০,০০০ জন) — ৳৬,০০০/মাস", sub: "Enterprise" },
];

const DISTRICTS = [
  "ঢাকা", "চট্টগ্রাম", "রাজশাহী", "খুলনা", "বরিশাল", "সিলেট", "রংপুর", "ময়মনসিংহ",
  "কুমিল্লা", "গাজীপুর", "নারায়ণগঞ্জ", "বগুড়া", "যশোর", "নোয়াখালী", "ফেনী", "কক্সবাজার",
];

export default function SignupPage() {
  const router = useRouter();
  const { toast } = useApp();
  const [form, setForm] = useState({
    institutionType: "SCHOOL",
    institutionNameBn: "",
    institutionName: "",
    district: "ঢাকা",
    slug: "",
    phone: "",
    ownerName: "",
    email: "",
    password: "",
    confirmPassword: "",
    planCode: "STARTER",
    agree: true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const cleanSlug = (v: string) =>
    v.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 36);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) {
      setError("পাসওয়ার্ড এবং পুনরায় পাসওয়ার্ড মিলছে না।");
      return;
    }
    if (!form.agree) {
      setError("দয়া করে সেবার শর্তাবলিতে সম্মতি দিন।");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          institutionName: form.institutionName || form.institutionNameBn,
          institutionNameBn: form.institutionNameBn,
          institutionType: form.institutionType,
          district: form.district,
          slug: form.slug || undefined,
          phone: form.phone,
          ownerName: form.ownerName,
          email: form.email,
          password: form.password,
          planCode: form.planCode,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error?.message || "নিবন্ধন ব্যর্থ হয়েছে।");
        return;
      }
      toast("🎉 অভিনন্দন! আপনার প্রতিষ্ঠানের ৭ দিনের ফ্রি ট্রায়াল চালু হয়েছে।");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("সার্ভারের সাথে সংযোগ করা যায়নি।");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f6f4]">
      {/* Header */}
      <header className="border-b border-[#e2e9e5] bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/images/edunexa-logo.jpg" alt="EduNexa" className="h-9 w-9 rounded-xl" />
            <span className="text-xl font-extrabold text-[#064230]">
              Edu<span className="text-[#f59e0b]">Nexa</span>
            </span>
          </Link>
          <div className="flex items-center gap-2.5">
            <Link href="/" className="text-xs font-semibold text-[#546960] hover:text-[#0b6e4f] inline-flex items-center gap-1">
              <ArrowLeft className="h-3.5 w-3.5" /> মূল পাতা
            </Link>
            <Link href="/login" className="edu-btn-ghost px-3.5 py-1.5 text-xs font-semibold">
              লগইন করুন
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8">
        {/* 7-day free trial banner (AmarShikkha-inspired) */}
        <div className="mb-6 flex flex-col gap-2 rounded-2xl border border-amber-300 bg-[#fef3c7] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f59e0b] text-stone-950">
              <Gift className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-amber-950">প্রথম ৭ দিন সম্পূর্ণ ফ্রি ব্যবহার করুন</p>
              <p className="text-xs text-amber-900/80">কোনো কার্ড বা অগ্রিম পেমেন্ট লাগবে না — সব ৩২টি মডিউল চালু থাকবে।</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#0b6e4f] border border-amber-200">
            <CheckCircle2 className="h-3.5 w-3.5" /> অটো সাবডোমেইন
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          {/* Step 1: Institution Info */}
          <section className="edu-card p-6 space-y-4">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#064230]">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0b6e4f] text-xs font-bold text-white">১</span>
              <Building2 className="h-4 w-4 text-[#0b6e4f]" /> প্রতিষ্ঠানের তথ্য
            </h2>

            <div>
              <label className="edu-label">প্রতিষ্ঠানের ধরন *</label>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {INST_TYPES.map((t) => {
                  const active = form.institutionType === t.id;
                  return (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() =>
                        setForm({
                          ...form,
                          institutionType: t.id,
                          planCode: t.id.includes("MADRASA") ? "MADRASA" : form.planCode,
                        })
                      }
                      className={`rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-[#0b6e4f] bg-[#e6f4ef] ring-1 ring-[#0b6e4f]"
                          : "border-[#e2e9e5] bg-white hover:border-[#b9cec4]"
                      }`}
                    >
                      <p className="text-xs font-bold text-[#10201a]">{t.bn}</p>
                      <p className="mt-0.5 text-[11px] text-[#5c7068]">{t.hint}</p>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] text-[#5c7068]">
                ধরন অনুযায়ী শুরুর শ্রেণি ও শাখা স্বয়ংক্রিয়ভাবে তৈরি হবে; পরে একাডেমিক মডিউল থেকে বদলানো যাবে।
              </p>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="edu-label">প্রতিষ্ঠানের নাম (বাংলা) *</label>
                <input required className="edu-input" placeholder="যেমন: আদর্শ মডেল স্কুল অ্যান্ড কলেজ" value={form.institutionNameBn} onChange={(e) => setForm({ ...form, institutionNameBn: e.target.value })} />
              </div>
              <div>
                <label className="edu-label">Institution Name (English) *</label>
                <input required className="edu-input" placeholder="e.g. Adarsha Model School" value={form.institutionName} onChange={(e) => setForm({ ...form, institutionName: e.target.value, slug: form.slug || cleanSlug(e.target.value.replace(/\s+/g, "-")) })} />
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-3">
              <div>
                <label className="edu-label">জেলা</label>
                <select className="edu-input" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
                  {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="edu-label">ঠিকানার কোড (Subdomain) *</label>
                <div className="flex overflow-hidden rounded-[10px] border border-[#e2e9e5] focus-within:border-[#0b6e4f]">
                  <div className="flex items-center bg-[#f4f7f5] px-3 text-[#0b6e4f]">
                    <Globe className="h-4 w-4" />
                  </div>
                  <input
                    required
                    minLength={3}
                    className="w-full bg-white px-3 py-2 text-sm outline-none"
                    placeholder="adarsha-school"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: cleanSlug(e.target.value) })}
                  />
                  <span className="flex items-center bg-[#f4f7f5] px-3 text-xs font-bold text-[#064230] whitespace-nowrap">
                    .edunexa.bd
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Step 2: Principal / Login Info */}
          <section className="edu-card p-6 space-y-4">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#064230]">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0b6e4f] text-xs font-bold text-white">২</span>
              <UserCheck className="h-4 w-4 text-[#0b6e4f]" /> প্রতিষ্ঠান প্রধানের তথ্য (লগইন)
            </h2>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="edu-label">প্রতিষ্ঠান প্রধানের নাম *</label>
                <input required className="edu-input" placeholder="মো. আবুল কালাম" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} />
              </div>
              <div>
                <label className="edu-label">মোবাইল নম্বর *</label>
                <input required className="edu-input" placeholder="017XX-XXXXXX" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="edu-label">ইমেইল ঠিকানা (লগইন ইউজারনেম) *</label>
              <input required type="email" className="edu-input" placeholder="principal@school.edu.bd" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="edu-label">পাসওয়ার্ড *</label>
                <input required type="password" minLength={6} className="edu-input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
              <div>
                <label className="edu-label">আবার পাসওয়ার্ড দিন *</label>
                <input required type="password" minLength={6} className="edu-input" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
              </div>
            </div>
          </section>

          {/* Step 3: Plan Selection */}
          <section className="edu-card p-6 space-y-4">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#064230]">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0b6e4f] text-xs font-bold text-white">৩</span>
              <Layers className="h-4 w-4 text-[#0b6e4f]" /> প্যাকেজ বাছাই (বার্ষিক নিলে ২ মাস ফ্রি)
            </h2>
            <select
              className="edu-input"
              value={form.planCode}
              onChange={(e) => setForm({ ...form, planCode: e.target.value })}
            >
              {PLANS.map((p) => (
                <option key={p.code} value={p.code}>{p.label}</option>
              ))}
            </select>

            <label className="flex items-start gap-2.5 text-xs font-medium text-[#3c5048]">
              <input type="checkbox" className="mt-0.5" checked={form.agree} onChange={(e) => setForm({ ...form, agree: e.target.checked })} />
              আমি তথ্যগুলো সঠিক দিয়েছি এবং EduNexa-এর সেবার শর্তাবলিতে সম্মত আছি।
            </label>

            <button disabled={loading} type="submit" className="edu-btn-primary w-full py-3.5 text-sm font-bold">
              {loading ? "আপনার প্রতিষ্ঠান তৈরি হচ্ছে..." : "৭ দিনের ফ্রি ট্রায়াল শুরু করুন →"}
            </button>
          </section>
        </form>
      </main>
    </div>
  );
}
