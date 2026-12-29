"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  UserPlus,
  Users,
  BookOpen,
  CalendarClock,
  CheckSquare,
  Award,
  CreditCard,
  Landmark,
  Briefcase,
  NotebookPen,
  Bell,
  Sparkles,
  Grid3x3,
  ShieldCheck,
  Settings,
  LogOut,
  Menu,
  X,
  GraduationCap,
  HeartHandshake,
  UserCheck,
  Globe,
} from "lucide-react";
import { useApp } from "./providers";
import { dict, t } from "@/lib/i18n";
import { getRoleLabel } from "@/lib/auth-labels";
import type { UserRole } from "@prisma/client";
import { localizeDigits } from "@/lib/utils";

interface ShellUser {
  userId: string;
  name: string;
  nameBn?: string | null;
  email: string;
  role: UserRole;
  tenantName: string;
  tenantNameBn?: string | null;
  tenantSlug: string;
  isPlatformAdmin: boolean;
}

interface NavGroup {
  label: { bn: string; en: string };
  items: Array<{
    href: string;
    label: { bn: string; en: string };
    icon: React.ComponentType<{ className?: string }>;
    highlight?: boolean;
    platformOnly?: boolean;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: dict.groups.overview,
    items: [
      { href: "/dashboard", label: dict.nav.dashboard, icon: LayoutDashboard },
      { href: "/admissions", label: dict.nav.admissions, icon: UserPlus },
      { href: "/students", label: dict.nav.students, icon: Users },
    ],
  },
  {
    label: dict.groups.academic,
    items: [
      { href: "/academics", label: dict.nav.academics, icon: BookOpen },
      { href: "/routine", label: dict.nav.routine, icon: CalendarClock },
      { href: "/attendance", label: dict.nav.attendance, icon: CheckSquare },
      { href: "/exams", label: dict.nav.exams, icon: Award },
      { href: "/homework", label: dict.nav.homework, icon: NotebookPen },
    ],
  },
  {
    label: dict.groups.finance,
    items: [
      { href: "/fees", label: dict.nav.fees, icon: CreditCard },
      { href: "/accounting", label: dict.nav.accounting, icon: Landmark },
      { href: "/hr", label: dict.nav.hr, icon: Briefcase },
    ],
  },
  {
    label: dict.groups.portals,
    items: [
      { href: "/communications", label: dict.nav.communications, icon: Bell },
      { href: "/ai-assistant", label: dict.nav.ai, icon: Sparkles, highlight: true },
      { href: "/portal/parent", label: dict.nav.parentPortal, icon: HeartHandshake },
      { href: "/portal/student", label: dict.nav.studentPortal, icon: GraduationCap },
      { href: "/portal/teacher", label: dict.nav.teacherPortal, icon: UserCheck },
    ],
  },
  {
    label: dict.groups.platform,
    items: [
      { href: "/modules", label: dict.nav.modules, icon: Grid3x3 },
      { href: "/saas", label: dict.nav.saas, icon: ShieldCheck, platformOnly: true },
      { href: "/settings", label: dict.nav.settings, icon: Settings },
    ],
  },
];

export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang, toast } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    toast(lang === "bn" ? "সফলভাবে লগআউট হয়েছে" : "Signed out successfully", "info");
    router.push("/login");
    router.refresh();
  };

  const todayStr = new Date().toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const navContent = (
    <div className="flex h-full flex-col bg-[#064230] text-white">
      {/* Brand header */}
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-4">
        <img
          src="/images/edunexa-logo.jpg"
          alt="EduNexa"
          className="h-10 w-10 rounded-xl border border-white/15 object-cover shadow-sm"
        />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-lg font-extrabold tracking-tight text-white">
              Edu<span className="text-[#f59e0b]">Nexa</span>
            </span>
            <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-100">
              ERP
            </span>
          </div>
          <p className="truncate text-[11px] text-emerald-100/75">
            {lang === "bn" ? user.tenantNameBn || user.tenantName : user.tenantName}
          </p>
        </div>
        <button
          onClick={() => setSidebarOpen(false)}
          className="ml-auto rounded-lg p-1 text-emerald-100 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.platformOnly || user.isPlatformAdmin || user.role === "SAAS_SUPER_ADMIN"
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.label.en}>
              <p className="mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200/55">
                {t(group.label, lang)}
              </p>
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href || pathname.startsWith(item.href + "/");
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition-all ${
                        active
                          ? "bg-[#f59e0b] text-[#17201c] font-semibold shadow-sm"
                          : item.highlight
                          ? "bg-emerald-800/70 text-amber-200 hover:bg-emerald-700/80"
                          : "text-emerald-50/90 hover:bg-[#0b5840] hover:text-white"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{t(item.label, lang)}</span>
                      {item.highlight && !active && (
                        <span className="ml-auto rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                          AI
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom user card */}
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-2.5 rounded-xl bg-white/10 p-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f59e0b] text-sm font-bold text-[#10201a]">
            {(user.nameBn || user.name).slice(0, 1)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">
              {lang === "bn" ? user.nameBn || user.name : user.name}
            </p>
            <p className="truncate text-[10px] text-emerald-200/80">
              {getRoleLabel(user.role, lang)}
            </p>
          </div>
          <button
            onClick={handleLogout}
            title={t(dict.common.logout, lang)}
            className="rounded-lg p-1.5 text-emerald-100 hover:bg-red-500/80 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f3f6f4]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen no-print">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="w-72 max-w-[82vw] h-full shadow-2xl">{navContent}</div>
          <div
            className="flex-1 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#e2e9e5] bg-white/95 px-4 backdrop-blur-md sm:px-6 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-[#e2e9e5] p-2 text-[#064230] hover:bg-[#f3f6f4] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#064230] sm:text-base">
                {lang === "bn" ? user.tenantNameBn || user.tenantName : user.tenantName}
              </p>
              <p className="hidden text-xs text-[#677b73] sm:block">
                {todayStr} • {localizeDigits("32", lang)}{" "}
                {lang === "bn" ? "মডিউল ইকোসিস্টেম" : "Module Ecosystem"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/ai-assistant"
              className="hidden items-center gap-1.5 rounded-lg bg-[#fef3c7] px-3 py-1.5 text-xs font-bold text-amber-900 border border-amber-200 hover:bg-amber-200/70 sm:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {lang === "bn" ? "AI সহকারী" : "AI Assistant"}
            </Link>

            {/* Bangla / English Toggle Pill */}
            <div className="inline-flex items-center rounded-lg border border-[#d6e0da] bg-[#f4f7f5] p-0.5 text-xs font-semibold">
              <Globe className="ml-1.5 mr-1 h-3.5 w-3.5 text-[#0b6e4f]" />
              <button
                onClick={() => setLang("bn")}
                className={`rounded-md px-2 py-1 transition ${
                  lang === "bn" ? "bg-[#0b6e4f] text-white shadow-sm" : "text-[#4a5e56]"
                }`}
              >
                বাংলা
              </button>
              <button
                onClick={() => setLang("en")}
                className={`rounded-md px-2 py-1 transition ${
                  lang === "en" ? "bg-[#0b6e4f] text-white shadow-sm" : "text-[#4a5e56]"
                }`}
              >
                EN
              </button>
            </div>

            <button
              onClick={handleLogout}
              className="hidden items-center gap-1.5 rounded-lg border border-[#e2e9e5] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#3f524a] hover:bg-red-50 hover:text-red-700 hover:border-red-200 md:inline-flex"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t(dict.common.logout, lang)}
            </button>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 px-4 py-5 pb-24 sm:px-6 md:pb-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        {/* Mobile Bottom Navigation (PWA style, honoring AmarShikkha screenshot) */}
        <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-[#e2e9e5] bg-white py-1.5 shadow-[0_-2px_10px_rgba(0,0,0,0.05)] md:hidden no-print">
          {[
            { href: "/dashboard", icon: LayoutDashboard, bn: "আজ", en: "Home" },
            { href: "/attendance", icon: CheckSquare, bn: "হাজিরা", en: "Attend" },
            { href: "/routine", icon: CalendarClock, bn: "রুটিন", en: "Routine" },
            { href: "/fees", icon: CreditCard, bn: "ফি", en: "Fees" },
            { href: "/communications", icon: Bell, bn: "নোটিশ", en: "Notices" },
          ].map((nav) => {
            const Icon = nav.icon;
            const active = pathname === nav.href;
            return (
              <Link
                key={nav.href}
                href={nav.href}
                className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold ${
                  active ? "text-[#0b6e4f]" : "text-[#677b73]"
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? "stroke-[2.5]" : ""}`} />
                <span>{lang === "bn" ? nav.bn : nav.en}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
