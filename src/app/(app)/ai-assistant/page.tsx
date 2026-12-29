"use client";

import React, { useState } from "react";
import { AlertTriangle, BookOpen, FileText, Send, ShieldCheck, Sparkles } from "lucide-react";
import { useApp } from "@/components/providers";
import { PageHeader } from "@/components/ui";
import { formatBDT, localizeDigits } from "@/lib/utils";

interface AtRiskItem {
  studentId: string;
  studentNumber: string;
  nameBn: string;
  className: string;
  attPct: number;
  due: number;
  riskScore: number;
  reasons: string[];
}

export default function AiAssistantPage() {
  const { lang } = useApp();
  const [mode, setMode] = useState<"CHAT" | "AT_RISK" | "QUESTION_GEN" | "NOTICE_DRAFT" | "LESSON_PLAN">("CHAT");
  const [prompt, setPrompt] = useState("প্রতিষ্ঠানের আজকের উপস্থিতি, বকেয়া ফি ও ফলাফলের সারসংক্ষেপ দাও");
  const [topic, setTopic] = useState("বীজগাণিতিক রাশি ও উৎপাদক");
  const [subject, setSubject] = useState("সাধারণ গণিত");
  const [className, setClassName] = useState("নবম শ্রেণি");
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState<string>("");
  const [atRisk, setAtRisk] = useState<AtRiskItem[]>([]);

  const runAi = async (customMode = mode) => {
    setLoading(true);
    setOutput("");
    setAtRisk([]);
    try {
      const res = await fetch("/api/v1/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: customMode, prompt, topic, subject, className }),
      });
      const json = await res.json();
      if (json.data) {
        if (json.data.atRisk) {
          setAtRisk(json.data.atRisk);
          setOutput(json.data.summary);
        } else {
          setOutput(json.data.content || "");
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={lang === "bn" ? "EduNexa AI শিক্ষা সহকারী (Module 28)" : "AI Education Assistant"}
        subtitle={lang === "bn" ? "লাইভ ডাটাবেস বিশ্লেষণ, ঝুঁকিপূর্ণ শিক্ষার্থী শনাক্ত, প্রশ্নপত্র, পাঠ পরিকল্পনা ও নোটিশ খসড়া" : "Human-in-the-loop AI insights, at-risk detection, MCQ generator & drafts"}
      />

      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-950">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <p>
          <strong>নিরাপত্তা নীতি:</strong> AI সহকারী কেবল বিশ্লেষণ ও খসড়া প্রস্তুত করে। মানব অনুমোদন ছাড়া কোনো শিক্ষার্থীর ফলাফল, হাজিরা বা আর্থিক হিসাব স্বয়ংক্রিয়ভাবে পরিবর্তন করা হয় না।
        </p>
      </div>

      {/* Mode Selector */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { id: "CHAT" as const, bn: "লাইভ প্রশ্নোত্তর", icon: Sparkles },
          { id: "AT_RISK" as const, bn: "ঝুঁকিপূর্ণ শিক্ষার্থী", icon: AlertTriangle },
          { id: "QUESTION_GEN" as const, bn: "MCQ প্রশ্নপত্র", icon: FileText },
          { id: "LESSON_PLAN" as const, bn: "পাঠ পরিকল্পনা", icon: BookOpen },
          { id: "NOTICE_DRAFT" as const, bn: "নোটিশ খসড়া", icon: Send },
        ].map((m) => {
          const Icon = m.icon;
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              onClick={() => {
                setMode(m.id);
                if (m.id === "AT_RISK") runAi("AT_RISK");
              }}
              className={`edu-card flex flex-col items-center gap-2 p-4 text-center transition ${
                active ? "border-[#0b6e4f] bg-[#e6f4ef] text-[#064230] shadow-sm" : "hover:border-[#b9cec4]"
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? "text-[#0b6e4f]" : "text-[#6e827a]"}`} />
              <span className="text-xs font-bold">{m.bn}</span>
            </button>
          );
        })}
      </div>

      {/* Input Card */}
      <div className="edu-card p-5 space-y-4">
        {mode === "CHAT" && (
          <div className="space-y-3">
            <label className="edu-label">বাংলা বা ইংরেজিতে প্রশ্ন লিখুন (লাইভ ডাটাবেস কুয়েরি)</label>
            <div className="flex flex-wrap gap-2">
              {[
                "মোট বকেয়া ফি কত?",
                "সামগ্রিক উপস্থিতির হার কেমন?",
                "সর্বশেষ পরীক্ষার ফলাফল ও ঝুঁকিপূর্ণ শিক্ষার্থী দেখাও",
              ].map((s) => (
                <button key={s} onClick={() => setPrompt(s)} className="rounded-full bg-[#f1f5f3] px-3 py-1 text-xs font-medium text-[#3b5048] hover:bg-[#e6f4ef]">
                  {s}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input className="edu-input flex-1" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
              <button disabled={loading} onClick={() => runAi("CHAT")} className="edu-btn-primary px-5 py-2 text-xs inline-flex items-center gap-1.5">
                <Send className="h-4 w-4" /> জিজ্ঞাসা করুন
              </button>
            </div>
          </div>
        )}

        {(mode === "QUESTION_GEN" || mode === "LESSON_PLAN") && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="edu-label">শ্রেণি</label><input className="edu-input" value={className} onChange={(e) => setClassName(e.target.value)} /></div>
              <div><label className="edu-label">বিষয়</label><input className="edu-input" value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
              <div><label className="edu-label">অধ্যায় / টপিক</label><input className="edu-input" value={topic} onChange={(e) => setTopic(e.target.value)} /></div>
            </div>
            <button disabled={loading} onClick={() => runAi(mode)} className="edu-btn-primary px-5 py-2.5 text-xs">
              <Sparkles className="mr-1.5 inline h-4 w-4" /> {mode === "QUESTION_GEN" ? "প্রশ্নপত্র খসড়া তৈরি করুন" : "পাঠ পরিকল্পনা তৈরি করুন"}
            </button>
          </div>
        )}

        {mode === "NOTICE_DRAFT" && (
          <div className="space-y-3">
            <label className="edu-label">নোটিশের বিষয়</label>
            <div className="flex gap-2">
              <input className="edu-input flex-1" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="যেমন: অভিভাবক সমাবেশ ২০২৭" />
              <button disabled={loading} onClick={() => runAi("NOTICE_DRAFT")} className="edu-btn-primary px-5 py-2 text-xs">খসড়া লিখুন</button>
            </div>
          </div>
        )}

        {mode === "AT_RISK" && (
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#4a5e56]">উপস্থিতি (&lt;৭৫%), অকৃতকার্য বিষয় এবং বকেয়া ফি-এর ভিত্তিতে রিয়েল-টাইম ঝুঁকি মূল্যায়ন</p>
            <button disabled={loading} onClick={() => runAi("AT_RISK")} className="edu-btn-primary px-4 py-2 text-xs">পুনরায় বিশ্লেষণ</button>
          </div>
        )}
      </div>

      {/* Output Area */}
      {loading && (
        <div className="edu-card p-8 text-center text-sm font-medium text-[#0b6e4f]">
          ✨ AI লাইভ তথ্য বিশ্লেষণ করছে...
        </div>
      )}

      {!loading && output && (
        <div className="edu-card p-6 border-l-4 border-l-[#0b6e4f]">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#0b6e4f]">AI Output (Human Review Required)</p>
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[#10201a]">{output}</pre>
        </div>
      )}

      {!loading && atRisk.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          {atRisk.map((st) => (
            <div key={st.studentId} className="edu-card border-l-4 border-l-red-500 p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#10201a]">{st.nameBn}</h3>
                  <p className="text-xs text-[#6e827a]">{st.studentNumber} • {st.className}</p>
                </div>
                <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-extrabold text-red-700">
                  Risk: {localizeDigits(st.riskScore, "bn")}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {st.reasons.map((r) => (
                  <span key={r} className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-900">{r}</span>
                ))}
              </div>
              <p className="mt-2 text-xs text-[#546960]">উপস্থিতি: <strong>{localizeDigits(st.attPct, "bn")}%</strong> • বকেয়া: <strong>{formatBDT(st.due, "bn")}</strong></p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
