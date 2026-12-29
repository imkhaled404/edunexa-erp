"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import type { Lang } from "@/lib/i18n";

interface ToastItem {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

interface AppContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  toast: (message: string, type?: ToastItem["type"]) => void;
}

const AppContext = createContext<AppContextValue>({
  lang: "bn",
  setLang: () => {},
  toggleLang: () => {},
  toast: () => {},
});

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("bn");
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("edunexa_lang");
      if (saved === "bn" || saved === "en") setLangState(saved);
    } catch {}
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem("edunexa_lang", next);
    } catch {}
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "bn" ? "en" : "bn");
  }, [lang, setLang]);

  const toast = useCallback((message: string, type: ToastItem["type"] = "success") => {
    const id = Math.random().toString(36).slice(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  return (
    <AppContext.Provider value={{ lang, setLang, toggleLang, toast }}>
      {children}
      <div className="fixed bottom-20 right-4 z-[999] flex flex-col gap-2 md:bottom-5 no-print">
        {toasts.map((item) => (
          <div
            key={item.id}
            className={`min-w-[240px] max-w-sm rounded-xl px-4 py-3 text-sm font-medium shadow-lg border transition-all ${
              item.type === "success"
                ? "bg-[#064230] text-white border-[#0b6e4f]"
                : item.type === "error"
                ? "bg-red-600 text-white border-red-700"
                : "bg-amber-500 text-stone-950 border-amber-600"
            }`}
          >
            {item.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
