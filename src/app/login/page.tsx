"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useApp } from "@/components/providers";

const DEMO_ACCOUNTS = [
  { label: "অধ্যক্ষ / অ্যাডমিন", sub: "আদর্শ উচ্চ বিদ্যালয় ও কলেজ", email: "admin@adarsha.edunexa.bd", role: "Owner", redirect: "/dashboard" },
  { label: "শিক্ষক পোর্টাল", sub: "ফারহানা ইয়াসমিন (গণিত)", email: "teacher@adarsha.edunexa.bd", role: "Teacher", redirect: "/portal/teacher" },
  { label: "হিসাবরক্ষক", sub: "ফি, রসিদ ও হিসাবরক্ষণ", email: "accountant@adarsha.edunexa.bd", role: "Accountant", redirect: "/fees" },
  { label: "অভিভাবক পোর্টাল", sub: "আব্দুল করিম (২ সন্তান)", email: "parent@adarsha.edunexa.bd", role: "Guardian", redirect: "/portal/parent" },
  { label: "শিক্ষার্থী পোর্টাল", sub: "আয়ান রহমান (৯ম শ্রেণি)", email: "student@adarsha.edunexa.bd", role: "Student", redirect: "/portal/student" },
  { label: "মাদ্রাসা টেন্যান্ট", sub: "দারুল উলুম নূরানী মাদ্রাসা", email: "principal@noormadrasa.edunexa.bd", role: "Madrasa", redirect: "/academics" },
  { label: "SaaS সুপার অ্যাডমিন", sub: "কেন্দ্রীয় প্ল্যাটফর্ম কনসোল", email: "superadmin@edunexa.com", role: "Super Admin", redirect: "/saas" },
];

function LoginContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useApp();
  const [tab, setTab] = useState<"login" | "register">(
    params.get("tab") === "register" ? "register" : "login"
  );
  const [email, setEmail] = useState("admin@adarsha.edunexa.bd");
  const [password, setPassword] = useState("EduNexa@2026");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Register state
  const [reg, setReg] = useState({
    institutionName: "",
    institutionNameBn: "",
    institutionType: "SCHOOL",
    ownerName: "",
    email: "",
    phone: "",
    password: "",
    planCode: "STARTER",
  });

  const performLogin = async (loginEmail: string, loginPass: string, redirectTo = "/dashboard") => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error?.message || "লগইন ব্যর্থ হয়েছে।");
        return;
      }
      toast("স্বাগতম! EduNexa ড্যাশবোর্ডে প্রবেশ করছেন...");
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError("সার্ভারের সাথে সংযোগ করা যায়নি।");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reg),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error?.message || "নিবন্ধন ব্যর্থ হয়েছে।");
        return;
      }
      toast("অভিনন্দন! আপনার প্রতিষ্ঠানের ১৪ দিনের ফ্রি ট্রায়াল চালু হয়েছে।");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("সার্ভারের সাথে সংযোগ করা যায়নি।");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f6f4] grid lg:grid-cols-12">
      {/* Left Brand Banner */}
      <div className="relative hidden lg:col-span-5 lg:flex flex-col justify-between overflow-hidden bg-[#064230] p-10 text-white">
        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <img src="/images/edunexa-logo.jpg" alt="EduNexa" className="h-10 w-10 rounded-xl shadow" />
            <span className="text-2xl font-extrabold tracking-tight">
              Edu<span className="text-[#f59e0b]">Nexa</span>
            </span>
          </Link>
          <h1 className="mt-10 text-3xl font-extrabold leading-snug">
            বাংলাদেশের আধুনিক <span className="text-[#f59e0b]">শিক্ষা প্রতিষ্ঠান</span> পরিচালনার পূর্ণাঙ্গ SaaS ERP
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-emerald-100/80">
            স্কুল, কলেজ ও মাদ্রাসা—একই কোরে মাল্টি-টেন্যান্ট RLS নিরাপত্তা, BD GPA ৫.০ রেজাল্ট, বিকাশ/নগদ ফি আদায়, পেরোল ও AI শিক্ষা সহকারী।
          </p>
        </div>

        <div className="relative z-10 my-6 overflow-hidden rounded-2xl border border-white/15 shadow-xl">
          <img src="/images/edunexa-campus.jpg" alt="Campus" className="h-52 w-full object-cover" />
        </div>

        <div className="relative z-10 space-y-2 text-xs text-emerald-100/85">
          <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-amber-400" /> PostgreSQL Row-Level Security (RLS)</div>
          <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-amber-400" /> ৩২টি সমন্বিত ERP মডিউল ও PWA সাপোর্ট</div>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex flex-col justify-center px-4 py-8 sm:px-8 lg:col-span-7 lg:px-14">
        <div className="mx-auto w-full max-w-xl">
          <Link href="/" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0b6e4f] hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> মূল পাতায় ফিরে যান
          </Link>

          <div className="edu-card p-6 sm:p-8">
            <div className="mb-5 flex rounded-xl bg-[#f1f5f3] p-1">
              <button
                onClick={() => { setTab("login"); setError(""); }}
                className={`flex-1 rounded-lg py-2 text-sm font-bold transition ${
                  tab === "login" ? "bg-[#0b6e4f] text-white shadow-sm" : "text-[#4a5e56]"
                }`}
              >
                সাইন ইন (Login)
              </button>
              <button
                onClick={() => { setTab("register"); setError(""); }}
                className={`flex-1 rounded-lg py-2 text-sm font-bold transition ${
                  tab === "register" ? "bg-[#0b6e4f] text-white shadow-sm" : "text-[#4a5e56]"
                }`}
              >
                নতুন প্রতিষ্ঠান নিবন্ধন
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            {tab === "login" ? (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    performLogin(email, password);
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="edu-label">ইমেইল ঠিকানা</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-[#73877f]" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="edu-input pl-9"
                        placeholder="admin@adarsha.edunexa.bd"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="edu-label">পাসওয়ার্ড</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-[#73877f]" />
                      <input
                        type={showPw ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="edu-input pl-9 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw(!showPw)}
                        className="absolute right-3 top-2.5 text-[#73877f] hover:text-[#10201a]"
                      >
                        {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="edu-btn-primary w-full py-2.5 text-sm"
                  >
                    {loading ? "প্রবেশ করা হচ্ছে..." : "ড্যাশবোর্ডে প্রবেশ করুন"}
                  </button>
                </form>

                {/* One-click Demo Accounts */}
                <div className="mt-6 border-t border-[#e2e9e5] pt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-[#064230]">
                      <UserCheck className="h-4 w-4 text-[#f59e0b]" />
                      দ্রুত ডেমো লগইন (Real Neon DB Accounts)
                    </p>
                    <span className="rounded bg-[#f1f5f3] px-2 py-0.5 text-[10px] font-semibold text-[#5a6f66]">
                      PW: EduNexa@2026
                    </span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {DEMO_ACCOUNTS.map((acc) => (
                      <button
                        key={acc.email}
                        type="button"
                        disabled={loading}
                        onClick={() => {
                          setEmail(acc.email);
                          setPassword("EduNexa@2026");
                          performLogin(acc.email, "EduNexa@2026", acc.redirect);
                        }}
                        className="flex flex-col items-start rounded-xl border border-[#e2e9e5] bg-[#f9fcfa] px-3 py-2 text-left transition hover:border-[#0b6e4f] hover:bg-[#e6f4ef]"
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-xs font-bold text-[#10201a]">{acc.label}</span>
                          <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#0b6e4f] border border-[#d6e2dc]">
                            {acc.role}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#5c7068]">{acc.sub}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="edu-label">প্রতিষ্ঠানের নাম (বাংলা)</label>
                    <input
                      required
                      className="edu-input"
                      placeholder="মডেল উচ্চ বিদ্যালয়"
                      value={reg.institutionNameBn}
                      onChange={(e) => setReg({ ...reg, institutionNameBn: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="edu-label">Institution Name (EN)</label>
                    <input
                      required
                      className="edu-input"
                      placeholder="Model High School"
                      value={reg.institutionName}
                      onChange={(e) => setReg({ ...reg, institutionName: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="edu-label">প্রতিষ্ঠানের ধরন</label>
                    <select
                      className="edu-input"
                      value={reg.institutionType}
                      onChange={(e) => setReg({ ...reg, institutionType: e.target.value })}
                    >
                      <option value="SCHOOL">স্কুল (School)</option>
                      <option value="COLLEGE">কলেজ (College)</option>
                      <option value="SCHOOL_AND_COLLEGE">স্কুল ও কলেজ</option>
                      <option value="MADRASA">মাদ্রাসা (Madrasa)</option>
                      <option value="KINDERGARTEN">কিন্ডারগার্টেন</option>
                      <option value="COACHING">কোচিং সেন্টার</option>
                    </select>
                  </div>
                  <div>
                    <label className="edu-label">SaaS প্ল্যান</label>
                    <select
                      className="edu-input"
                      value={reg.planCode}
                      onChange={(e) => setReg({ ...reg, planCode: e.target.value })}
                    >
                      <option value="STARTER">স্টার্টার (৳ ৩০০/মাস)</option>
                      <option value="MADRASA">মাদ্রাসা স্পেশাল (৳ ৯০০/মাস)</option>
                      <option value="STANDARD">স্ট্যান্ডার্ড (৳ ১,২০০/মাস)</option>
                      <option value="PROFESSIONAL">প্রফেশনাল (৳ ২,৫০০/মাস)</option>
                    </select>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="edu-label">প্রধান / মালিকের নাম</label>
                    <input
                      required
                      className="edu-input"
                      placeholder="মো. আবুল কালাম"
                      value={reg.ownerName}
                      onChange={(e) => setReg({ ...reg, ownerName: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="edu-label">মোবাইল নম্বর</label>
                    <input
                      required
                      className="edu-input"
                      placeholder="01711-000000"
                      value={reg.phone}
                      onChange={(e) => setReg({ ...reg, phone: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="edu-label">ইমেইল</label>
                    <input
                      required
                      type="email"
                      className="edu-input"
                      placeholder="principal@school.edu.bd"
                      value={reg.email}
                      onChange={(e) => setReg({ ...reg, email: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="edu-label">পাসওয়ার্ড (ন্যূনতম ৬ অক্ষর)</label>
                    <input
                      required
                      type="password"
                      minLength={6}
                      className="edu-input"
                      value={reg.password}
                      onChange={(e) => setReg({ ...reg, password: e.target.value })}
                    />
                  </div>
                </div>
                <button disabled={loading} type="submit" className="edu-btn-primary w-full py-2.5 text-sm inline-flex items-center justify-center gap-2">
                  <Building2 className="h-4 w-4" />
                  {loading ? "প্রতিষ্ঠান তৈরি হচ্ছে..." : "১৪ দিনের ফ্রি ট্রায়াল চালু করুন"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f3f6f4]" />}>
      <LoginContent />
    </Suspense>
  );
}
