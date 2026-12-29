import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  Calculator,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  Gift,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSession();
  if (session) {
    redirect("/dashboard");
  }

  const tierPricing = [
    { students: "৫০ জন পর্যন্ত", monthly: "৳৩০০/মাস", yearly: "৳৩,০০০/বছর", plan: "STARTER" },
    { students: "১৫০ জন পর্যন্ত", monthly: "৳৬৫০/মাস", yearly: "৳৬,৫০০/বছর", plan: "STANDARD" },
    { students: "২৫০ জন পর্যন্ত", monthly: "৳১,০০০/মাস", yearly: "৳১০,০০০/বছর", plan: "STANDARD" },
    { students: "৩৫০ জন পর্যন্ত", monthly: "৳১,৪০০/মাস", yearly: "৳১৪,০০০/বছর", plan: "STANDARD" },
    { students: "মাদ্রাসা স্পেশাল (৫০০ জন)", monthly: "৳৯০০/মাস", yearly: "৳৯,০০০/বছর", plan: "MADRASA" },
    { students: "১,২০০ জন পর্যন্ত", monthly: "৳২,৫০০/মাস", yearly: "৳২৫,০০০/বছর", plan: "PROFESSIONAL" },
  ];

  const highlights = [
    { icon: Users, title: "ভর্তি ও শিক্ষার্থী তথ্য (SIS)", desc: "অনলাইন আবেদন, মেরিট লিস্ট, QR আইডি কার্ড, প্রমোশন ও টিসি" },
    { icon: BookOpen, title: "স্কুল, কলেজ ও মাদ্রাসা", desc: "ডাইনামিক শ্রেণি কাঠামো, এবতেদায়ী–কামিল, হিফজ ও নাজেরা ট্র্যাকিং" },
    { icon: Award, title: "পরীক্ষা ও BD GPA ৫.০", desc: "৪র্থ বিষয় বোনাসসহ অটো ফলাফল, ট্যাবুলেশন ও প্রিন্টেবল মার্কশিট" },
    { icon: CreditCard, title: "ফি, বিকাশ/নগদ ও হিসাব", desc: "রসিদ, বকেয়া, ভাউচার, তহবিলভিত্তিক লেজার ও HR পেরোল" },
    { icon: Sparkles, title: "AI শিক্ষা সহকারী", desc: "ঝুঁকিপূর্ণ শিক্ষার্থী শনাক্ত, প্রশ্নপত্র, পাঠ পরিকল্পনা ও নোটিশ খসড়া" },
    { icon: ShieldCheck, title: "PostgreSQL RLS নিরাপত্তা", desc: "প্রতিটি প্রতিষ্ঠানের ডেটা সম্পূর্ণ আলাদা, RBAC ও পূর্ণাঙ্গ অডিট লগ" },
  ];

  const sectors = [
    "স্কুল ম্যানেজমেন্ট", "কলেজ ম্যানেজমেন্ট", "মাদ্রাসা (আলিয়া)", "কওমি ও হিফজ মাদ্রাসা",
    "কিন্ডারগার্টেন", "ক্যাডেট স্কুল/মাদ্রাসা", "কোচিং সেন্টার", "একাধিক ক্যাম্পাস / শাখা",
  ];

  const faqs = [
    { q: "সফটওয়্যারটি কি মোবাইলে চলে?", a: "হ্যাঁ। কম দামের অ্যান্ড্রয়েড ফোন থেকেও ব্রাউজারে ও PWA অ্যাপে সব কাজ করা যায়।" },
    { q: "আমাদের তথ্য কি নিরাপদ?", a: "প্রতিটি প্রতিষ্ঠানের তথ্য PostgreSQL Row-Level Security (RLS) দিয়ে আলাদা রাখা হয় এবং রোল-ভিত্তিক অনুমতি ও অডিট লগ থাকে।" },
    { q: "একাধিক শাখার হিসাব কি আলাদা থাকে?", a: "হ্যাঁ। প্রতিটি ক্যাম্পাস/শাখার শিক্ষার্থী, আদায় ও হিসাব আলাদা রাখা যায় এবং প্রতিষ্ঠান প্রধান সম্মিলিত রিপোর্ট দেখেন।" },
    { q: "কীভাবে পেমেন্ট করা যায়?", a: "বিকাশ, নগদ, রকেট, কার্ড বা ব্যাংক ট্রান্সফারের মাধ্যমে ফি ও সাবস্ক্রিপশন পরিশোধের সুবিধা রয়েছে।" },
  ];

  return (
    <div className="min-h-screen bg-[#f4f7f5] text-[#10201a]">
      {/* Free Trial Top Ribbon */}
      <div className="bg-[#f59e0b] px-4 py-1.5 text-center text-xs font-bold text-stone-950">
        <Gift className="mr-1 inline h-3.5 w-3.5" />
        প্রথম ৭ দিন সম্পূর্ণ ফ্রি ব্যবহার করুন — কোনো কার্ড লাগবে না, সব ৩২টি মডিউল চালু থাকবে!{" "}
        <Link href="/signup" className="ml-2 underline font-extrabold">এখনই শুরু করুন →</Link>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#e2e9e5] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <img src="/images/edunexa-logo.jpg" alt="EduNexa" className="h-9 w-9 rounded-xl object-cover shadow-sm" />
            <div>
              <span className="text-xl font-extrabold tracking-tight text-[#064230]">
                Edu<span className="text-[#f59e0b]">Nexa</span>
              </span>
              <p className="hidden text-[10px] font-medium text-[#5c7068] sm:block">
                Manage Education. Simplify Everything.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/gpa-calculator" className="hidden items-center gap-1.5 rounded-lg border border-[#d6e2dc] bg-white px-3 py-2 text-xs font-semibold text-[#064230] hover:bg-[#e6f4ef] md:inline-flex">
              <Calculator className="h-3.5 w-3.5" /> GPA ক্যালকুলেটর
            </Link>
            <Link href="/apply" className="hidden items-center gap-1.5 rounded-lg border border-[#d6e2dc] bg-white px-3 py-2 text-xs font-semibold text-[#064230] hover:bg-[#e6f4ef] sm:inline-flex">
              <FileCheck2 className="h-3.5 w-3.5" /> ভর্তি ও যাচাই
            </Link>
            <Link href="/login" className="edu-btn-ghost px-3.5 py-2 text-xs font-bold">
              লগইন
            </Link>
            <Link href="/signup" className="edu-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm">
              ফ্রি শুরু করুন
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#064230] text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-18">
          <div className="lg:col-span-6 space-y-5">
            <p className="inline-block rounded-lg bg-white/10 px-3 py-1 text-xs font-semibold text-amber-300">
              স্কুল • কলেজ • মাদ্রাসা • কওমি / হিফজ • ৩২+ মডিউল
            </p>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              খাতা-কলমের ঝামেলা আর নয়, <span className="text-[#f59e0b]">সব শিক্ষা ব্যবস্থাপনা</span> এক প্ল্যাটফর্মে
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-emerald-50/85">
              শিক্ষার্থী ভর্তি, হাজিরা, পরীক্ষা ও GPA ৫.০ ফলাফল, ফি আদায়, হিসাব-নিকাশ, শিক্ষক বেতন, নোটিশ ও SMS, হিফজ ট্র্যাকার এবং AI শিক্ষা সহকারী — সবকিছু এক আধুনিক Cloud SaaS ERP-তে।
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link href="/login" className="edu-btn-accent inline-flex items-center gap-2 px-6 py-3 text-sm font-bold shadow-lg">
                লাইভ ডেমো দেখুন (৭টি রোল)
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/signup" className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20">
                <Building2 className="h-4 w-4" />
                ৭ দিন ফ্রি রেজিস্ট্রেশন
              </Link>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs text-emerald-100/80">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-amber-400" /> বাংলা ও ইংরেজি সাপোর্ট</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-amber-400" /> মোবাইল PWA প্রস্তুত</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-amber-400" /> Neon PostgreSQL + RLS</span>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/5 shadow-2xl">
              <img src="/images/edunexa-campus.jpg" alt="EduNexa Education Campus" className="h-60 w-full object-cover sm:h-72" />
            </div>
            {/* Live Snapshot Strip (AmarShikkha-style summary) */}
            <div className="grid grid-cols-3 gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm text-center">
              <div><p className="text-xl font-extrabold text-amber-300">৪১২+</p><p className="text-[11px] text-emerald-100">সক্রিয় শিক্ষার্থী</p></div>
              <div><p className="text-xl font-extrabold text-white">৯৬%</p><p className="text-[11px] text-emerald-100">দৈনিক উপস্থিতি</p></div>
              <div><p className="text-xl font-extrabold text-emerald-300">৳১৮,৫০০</p><p className="text-[11px] text-emerald-100">আজকের আদায়</p></div>
            </div>
          </div>
        </div>
      </section>

      {/* Institution Sectors Strip */}
      <section className="border-b border-[#e2e9e5] bg-white py-5">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-2 px-4">
          {sectors.map((s) => (
            <span key={s} className="rounded-full border border-[#d6e2dc] bg-[#f4faf7] px-3.5 py-1.5 text-xs font-semibold text-[#064230]">
              {s}
            </span>
          ))}
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold text-[#064230] sm:text-3xl">ভর্তি থেকে মার্কশিট — ৩২+ সমন্বিত মডিউল</h2>
          <p className="mt-2 text-sm text-[#546960]">প্রতিটি মডিউল একে অপরের সাথে যুক্ত — স্বয়ংক্রিয় ডেটা ফ্লো ও পূর্ণাঙ্গ নিরাপত্তা।</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {highlights.map((h) => {
            const Icon = h.icon;
            return (
              <div key={h.title} className="edu-card edu-card-hover p-5">
                <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#e6f4ef] text-[#0b6e4f]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-[#10201a]">{h.title}</h3>
                <p className="mt-1 text-sm text-[#5a6f66]">{h.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Student-Count Pricing Table (AmarShikkha-inspired) */}
      <section className="border-t border-[#e2e9e5] bg-white py-14">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold text-[#064230] sm:text-3xl">শিক্ষার্থী সংখ্যা অনুযায়ী প্যাকেজ ও দাম</h2>
            <p className="mt-2 text-sm text-[#546960]">সব প্যাকেজে সব ফিচার — বার্ষিক নিলে দুই মাস সম্পূর্ণ ফ্রি!</p>
          </div>
          <div className="edu-card overflow-hidden">
            <table className="edu-table w-full">
              <thead>
                <tr><th>শিক্ষার্থী সংখ্যা</th><th>মাসিক বিল</th><th>বার্ষিক বিল (২ মাস ফ্রি)</th><th></th></tr>
              </thead>
              <tbody>
                {tierPricing.map((row) => (
                  <tr key={row.students}>
                    <td className="font-bold text-[#064230]">{row.students}</td>
                    <td className="text-base font-extrabold text-[#10201a]">{row.monthly}</td>
                    <td className="text-xs font-semibold text-[#0b6e4f]">{row.yearly}</td>
                    <td className="text-right">
                      <Link href="/signup" className="edu-btn-primary inline-block px-4 py-1.5 text-xs">ফ্রি শুরু করুন</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <h2 className="mb-6 text-center text-2xl font-bold text-[#064230]">সাধারণ প্রশ্নোত্তর (FAQ)</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {faqs.map((f) => (
            <div key={f.q} className="edu-card p-5">
              <h3 className="text-sm font-bold text-[#064230]">{f.q}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#52665e]">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-[#e2e9e5] bg-[#064230] py-8 text-center text-xs text-emerald-100/80">
        <div className="mb-3 flex flex-wrap justify-center gap-4 text-emerald-100">
          <Link href="/signup" className="hover:underline">রেজিস্ট্রেশন</Link>
          <Link href="/login" className="hover:underline">লগইন / লাইভ ডেমো</Link>
          <Link href="/apply" className="hover:underline">অনলাইন ভর্তি ও QR যাচাই</Link>
          <Link href="/gpa-calculator" className="hover:underline">BD GPA ক্যালকুলেটর</Link>
        </div>
        <p className="font-semibold text-white">EduNexa — Complete Education ERP Ecosystem</p>
        <p className="mt-1">Manage Education. Simplify Everything. • School • College • Madrasa</p>
      </footer>
    </div>
  );
}
