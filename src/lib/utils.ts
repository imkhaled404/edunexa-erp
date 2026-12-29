import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBanglaDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function localizeDigits(value: string | number, lang: "bn" | "en"): string {
  return lang === "bn" ? toBanglaDigits(value) : String(value);
}

export function formatBDT(amount: number | string, lang: "bn" | "en" = "bn"): string {
  const num = Number(amount || 0);
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(num);
  return lang === "bn" ? `৳ ${toBanglaDigits(formatted)}` : `৳ ${formatted}`;
}

export function formatDateLocal(
  date: Date | string | null | undefined,
  lang: "bn" | "en" = "bn"
): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  const str = d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  return str;
}

export interface GradeResult {
  letter: string;
  point: number;
  status: "PASS" | "FAIL";
}

/**
 * Official Bangladesh NCTB / Education Board 5.0 GPA Grading Scale
 */
export function calculateBDGrade(obtained: number, fullMarks = 100): GradeResult {
  if (fullMarks <= 0) return { letter: "F", point: 0, status: "FAIL" };
  const pct = (obtained / fullMarks) * 100;
  if (pct >= 80) return { letter: "A+", point: 5.0, status: "PASS" };
  if (pct >= 70) return { letter: "A", point: 4.0, status: "PASS" };
  if (pct >= 60) return { letter: "A-", point: 3.5, status: "PASS" };
  if (pct >= 50) return { letter: "B", point: 3.0, status: "PASS" };
  if (pct >= 40) return { letter: "C", point: 2.0, status: "PASS" };
  if (pct >= 33) return { letter: "D", point: 1.0, status: "PASS" };
  return { letter: "F", point: 0.0, status: "FAIL" };
}

/**
 * Calculate overall GPA with Bangladesh optional (4th) subject bonus rule:
 * Bonus = max(0, optionalPoint - 2.0), added to compulsory GPA sum and capped at 5.00
 */
export function calculateOverallGPA(
  subjects: Array<{ obtained: number; fullMarks: number; isOptional?: boolean }>
): { gpa: number; letter: string; status: "PASS" | "FAIL"; failedCount: number } {
  const compulsory = subjects.filter((s) => !s.isOptional);
  const optional = subjects.filter((s) => s.isOptional);

  if (compulsory.length === 0) {
    return { gpa: 0, letter: "F", status: "FAIL", failedCount: 0 };
  }

  let failedCount = 0;
  let totalPoints = 0;
  for (const s of compulsory) {
    const g = calculateBDGrade(s.obtained, s.fullMarks);
    if (g.status === "FAIL") failedCount++;
    totalPoints += g.point;
  }

  if (failedCount > 0) {
    return { gpa: 0, letter: "F", status: "FAIL", failedCount };
  }

  let bonus = 0;
  for (const s of optional) {
    const g = calculateBDGrade(s.obtained, s.fullMarks);
    if (g.point > 2) bonus += g.point - 2;
  }

  const rawGpa = (totalPoints + bonus) / compulsory.length;
  const gpa = Math.min(5.0, Math.round(rawGpa * 100) / 100);
  let letter = "F";
  if (gpa === 5) letter = "A+";
  else if (gpa >= 4) letter = "A";
  else if (gpa >= 3.5) letter = "A-";
  else if (gpa >= 3) letter = "B";
  else if (gpa >= 2) letter = "C";
  else if (gpa >= 1) letter = "D";

  return { gpa, letter, status: "PASS", failedCount: 0 };
}

export function generateRequestId(): string {
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function generateReceiptCode(prefix: string): string {
  const rand = Math.floor(1000 + Math.random() * 9000);
  const d = new Date();
  const ym = `${String(d.getFullYear()).slice(-2)}${String(d.getMonth() + 1).padStart(2, "0")}`;
  return `${prefix}-${ym}-${rand}`;
}

export function csvEscape(value: unknown): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
