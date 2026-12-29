import type { UserRole } from "@prisma/client";

export function getRoleLabel(role: UserRole, lang: "bn" | "en" = "bn"): string {
  const labels: Record<UserRole, { bn: string; en: string }> = {
    SAAS_SUPER_ADMIN: { bn: "SaaS সুপার অ্যাডমিন", en: "SaaS Super Admin" },
    SAAS_SUPPORT_ADMIN: { bn: "সাপোর্ট অ্যাডমিন", en: "Support Admin" },
    INSTITUTION_OWNER: { bn: "প্রতিষ্ঠান প্রধান", en: "Institution Owner" },
    GOVERNING_BODY: { bn: "পরিচালনা কমিটি", en: "Governing Body" },
    PRINCIPAL: { bn: "অধ্যক্ষ / প্রধান শিক্ষক", en: "Principal" },
    VICE_PRINCIPAL: { bn: "উপাধ্যক্ষ", en: "Vice Principal" },
    ACADEMIC_COORDINATOR: { bn: "কো-অর্ডিনেটর", en: "Coordinator" },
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
