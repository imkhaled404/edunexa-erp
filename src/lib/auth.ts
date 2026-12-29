import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import type { UserRole } from "@prisma/client";

export const SESSION_COOKIE_NAME = "edunexa_session";
export const LANG_COOKIE_NAME = "edunexa_lang";

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET || "dev-edunexa-fallback-secret-change-in-prod-32bytes";
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  nameBn?: string | null;
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  tenantNameBn?: string | null;
  role: UserRole;
  isPlatformAdmin: boolean;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.userId || !payload.tenantId || !payload.role) return null;
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await signSessionToken(payload);
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
}

// Role-Based Access Control (RBAC) permission sets
export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  SAAS_SUPER_ADMIN: ["*"],
  SAAS_SUPPORT_ADMIN: ["platform.read", "tenants.read", "audit.read"],
  INSTITUTION_OWNER: ["*"],
  GOVERNING_BODY: ["reports.read", "students.read", "academics.read", "finance.read", "audit.read"],
  PRINCIPAL: [
    "students.*", "admissions.*", "academics.*", "routine.*", "attendance.*",
    "exams.*", "fees.read", "finance.read", "hr.*", "notices.*", "library.*",
    "certificates.*", "ai.use", "reports.*", "settings.read", "audit.read",
  ],
  VICE_PRINCIPAL: [
    "students.*", "admissions.read", "academics.*", "routine.*", "attendance.*",
    "exams.*", "notices.*", "library.read", "certificates.read", "ai.use", "reports.read",
  ],
  ACADEMIC_COORDINATOR: [
    "academics.*", "routine.*", "students.read", "attendance.read", "exams.*",
    "notices.*", "ai.use", "reports.read",
  ],
  ACCOUNTANT: [
    "fees.*", "finance.*", "students.read", "reports.finance", "payments.*", "ai.use",
  ],
  HR_MANAGER: ["hr.*", "attendance.*", "employees.*", "payroll.*", "notices.read", "reports.read"],
  ADMISSION_OFFICER: ["admissions.*", "students.create", "students.read", "academics.read", "notices.read"],
  EXAM_CONTROLLER: ["exams.*", "academics.read", "students.read", "certificates.*", "reports.read"],
  TEACHER: [
    "students.read", "academics.read", "routine.read", "attendance.mark",
    "attendance.read", "exams.marks.enter", "exams.read", "homework.*",
    "notices.read", "ai.use", "hr.self",
  ],
  LIBRARIAN: ["library.*", "students.read", "notices.read"],
  TRANSPORT_MANAGER: ["transport.*", "students.read", "notices.read"],
  HOSTEL_MANAGER: ["hostel.*", "students.read", "notices.read"],
  STUDENT: ["portal.student", "homework.read", "exams.self", "fees.self", "notices.read", "ai.use"],
  GUARDIAN: ["portal.parent", "fees.self", "exams.self", "notices.read", "ai.use"],
  RECEPTIONIST: ["admissions.read", "students.read", "notices.read", "fees.read"],
  AUDITOR: ["finance.read", "fees.read", "hr.read", "audit.read", "reports.read"],
};

export function hasPermission(role: UserRole, permission: string, isPlatformAdmin = false): boolean {
  if (isPlatformAdmin || role === "SAAS_SUPER_ADMIN") return true;
  const perms = ROLE_PERMISSIONS[role] ?? [];
  if (perms.includes("*")) return true;
  if (perms.includes(permission)) return true;
  const [domain] = permission.split(".");
  if (perms.includes(`${domain}.*`)) return true;
  return false;
}

export function getRoleLabel(role: UserRole, lang: "bn" | "en" = "bn"): string {
  const labels: Record<UserRole, { bn: string; en: string }> = {
    SAAS_SUPER_ADMIN: { bn: "SaaS সুপার অ্যাডমিন", en: "SaaS Super Admin" },
    SAAS_SUPPORT_ADMIN: { bn: "সাপোর্ট অ্যাডমিন", en: "Support Admin" },
    INSTITUTION_OWNER: { bn: "প্রতিষ্ঠান প্রধান / মালিক", en: "Institution Owner" },
    GOVERNING_BODY: { bn: "পরিচালনা কমিটি", en: "Governing Body" },
    PRINCIPAL: { bn: "অধ্যক্ষ / প্রধান শিক্ষক", en: "Principal / Headmaster" },
    VICE_PRINCIPAL: { bn: "উপাধ্যক্ষ", en: "Vice Principal" },
    ACADEMIC_COORDINATOR: { bn: "একাডেমিক কো-অর্ডিনেটর", en: "Academic Coordinator" },
    ACCOUNTANT: { bn: "হিসাবরক্ষক", en: "Accountant" },
    HR_MANAGER: { bn: "এইচআর ম্যানেজার", en: "HR Manager" },
    ADMISSION_OFFICER: { bn: "ভর্তি কর্মকর্তা", en: "Admission Officer" },
    EXAM_CONTROLLER: { bn: "পরীক্ষা নিয়ন্ত্রক", en: "Exam Controller" },
    TEACHER: { bn: "শিক্ষক", en: "Teacher" },
    LIBRARIAN: { bn: "গ্রন্থাগারিক", en: "Librarian" },
    TRANSPORT_MANAGER: { bn: "পরিবহন ম্যানেজার", en: "Transport Manager" },
    HOSTEL_MANAGER: { bn: "হোস্টেল সুপার", en: "Hostel Manager" },
    STUDENT: { bn: "শিক্ষার্থী", en: "Student" },
    GUARDIAN: { bn: "অভিভাবক", en: "Guardian" },
    RECEPTIONIST: { bn: "অভ্যর্থনাকারী", en: "Receptionist" },
    AUDITOR: { bn: "অডিটর", en: "Auditor" },
  };
  return labels[role]?.[lang] ?? role;
}
