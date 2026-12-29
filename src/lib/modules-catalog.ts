export interface ErpModuleDef {
  no: string;
  titleEn: string;
  titleBn: string;
  descBn: string;
  descEn: string;
  category: "CORE" | "ACADEMIC" | "FINANCE" | "PORTAL" | "OPERATIONS" | "PLATFORM";
  status: "LIVE" | "ACTIVE_DEMO" | "READY_SCHEMA";
  href: string;
}

export const ERP_MODULES: ErpModuleDef[] = [
  { no: "01", titleEn: "Institution & Organization", titleBn: "প্রতিষ্ঠান ও প্রশাসন", descBn: "ক্যাম্পাস, শাখা, EIIN, MPO ও পরিচালনা পর্ষদ", descEn: "Campus, branch, EIIN, MPO & governance", category: "CORE", status: "LIVE", href: "/settings" },
  { no: "02", titleEn: "Admission Management", titleBn: "ভর্তি ব্যবস্থাপনা", descBn: "অনলাইন আবেদন, মেরিট লিস্ট ও অটো এনরোলমেন্ট", descEn: "Online forms, merit list & auto enrollment", category: "CORE", status: "LIVE", href: "/admissions" },
  { no: "03", titleEn: "Student Information System", titleBn: "শিক্ষার্থী তথ্য (SIS)", descBn: "পূর্ণাঙ্গ প্রোফাইল, ডিজিটাল QR আইডি ও টিসি", descEn: "Profiles, QR digital ID cards & TC", category: "CORE", status: "LIVE", href: "/students" },
  { no: "04", titleEn: "Academic & Madrasa Structure", titleBn: "একাডেমিক ও মাদ্রাসা", descBn: "ডাইনামিক শ্রেণি, শাখা, বিষয় ও হিফজ ট্র্যাকার", descEn: "Dynamic classes, subjects & Hifz tracker", category: "ACADEMIC", status: "LIVE", href: "/academics" },
  { no: "05", titleEn: "Class & Routine Management", titleBn: "ক্লাস ও রুটিন", descBn: "কনফ্লিক্ট ডিটেকশনসহ সাপ্তাহিক রুটিন বিল্ডার", descEn: "Routine builder with conflict detection", category: "ACADEMIC", status: "LIVE", href: "/routine" },
  { no: "06", titleEn: "Attendance Management", titleBn: "উপস্থিতি ব্যবস্থাপনা", descBn: "শিক্ষার্থী-শিক্ষক হাজিরা, QR ও SMS অ্যালার্ট", descEn: "Student/staff attendance, QR & alerts", category: "ACADEMIC", status: "LIVE", href: "/attendance" },
  { no: "07", titleEn: "Examination & Results", titleBn: "পরীক্ষা ও ফলাফল", descBn: "নম্বর এন্ট্রি, BD GPA ৫.০, ট্যাবুলেশন ও মার্কশিট", descEn: "Marks, BD GPA 5.0, tabulation & marksheet", category: "ACADEMIC", status: "LIVE", href: "/exams" },
  { no: "08", titleEn: "Fees & Billing Management", titleBn: "ফি ও বিলিং", descBn: "ইনভয়েস, বিকাশ/নগদ/রকেট পেমেন্ট ও রসিদ", descEn: "Invoices, MFS payments & digital receipts", category: "FINANCE", status: "LIVE", href: "/fees" },
  { no: "09", titleEn: "Accounting & Finance", titleBn: "হিসাবরক্ষণ ও অর্থ", descBn: "চার্ট অব অ্যাকাউন্টস, ভাউচার, লেজার ও ট্রায়াল ব্যালেন্স", descEn: "COA, vouchers, ledger & trial balance", category: "FINANCE", status: "LIVE", href: "/accounting" },
  { no: "10", titleEn: "HR & Payroll Management", titleBn: "এইচআর ও পেরোল", descBn: "কর্মচারী প্রোফাইল, ছুটি অনুমোদন ও বেতন শিট", descEn: "Employees, leave approval & payslips", category: "FINANCE", status: "LIVE", href: "/hr" },
  { no: "11", titleEn: "Teacher Management", titleBn: "শিক্ষক ব্যবস্থাপনা", descBn: "শিক্ষক প্রোফাইল, বিষয় বণ্টন ও পাঠ পরিকল্পনা", descEn: "Teacher profiles, assignments & workload", category: "ACADEMIC", status: "LIVE", href: "/hr" },
  { no: "12", titleEn: "Parent & Guardian Portal", titleBn: "অভিভাবক পোর্টাল", descBn: "একাধিক সন্তান ট্র্যাকিং, ফলাফল ও অনলাইন ফি", descEn: "Multi-child tracking, results & fee pay", category: "PORTAL", status: "LIVE", href: "/portal/parent" },
  { no: "13", titleEn: "Student & Teacher Portal", titleBn: "শিক্ষার্থী ও শিক্ষক পোর্টাল", descBn: "আলাদা ড্যাশবোর্ড, রুটিন, ডিজিটাল আইডি ও হাজিরা", descEn: "Dedicated portals for students & teachers", category: "PORTAL", status: "LIVE", href: "/portal/student" },
  { no: "14", titleEn: "Learning Management (LMS)", titleBn: "অনলাইন শিক্ষা (LMS)", descBn: "ভিডিও লেসন, লাইভ ক্লাস ও ডিজিটাল কন্টেন্ট", descEn: "Courses, live classes & study materials", category: "ACADEMIC", status: "ACTIVE_DEMO", href: "/homework" },
  { no: "15", titleEn: "Homework & Assignment", titleBn: "হোমওয়ার্ক ও অ্যাসাইনমেন্ট", descBn: "শ্রেণিভিত্তিক কাজ প্রদান ও মূল্যায়ন", descEn: "Class homework creation & evaluation", category: "ACADEMIC", status: "LIVE", href: "/homework" },
  { no: "16", titleEn: "Library Management", titleBn: "লাইব্রেরি ব্যবস্থাপনা", descBn: "বইয়ের তালিকা, ইস্যু, রিটার্ন ও জরিমানা", descEn: "Catalog, issue, return & late fines", category: "OPERATIONS", status: "LIVE", href: "/modules?tab=library" },
  { no: "17", titleEn: "Transport Management", titleBn: "পরিবহন ব্যবস্থাপনা", descBn: "বাস রুট, ড্রাইভার ও GPS ট্র্যাকিং", descEn: "Vehicles, routes & GPS tracking ready", category: "OPERATIONS", status: "READY_SCHEMA", href: "/modules" },
  { no: "18", titleEn: "Hostel Management", titleBn: "হোস্টেল ব্যবস্থাপনা", descBn: "রুম, সিট বরাদ্দ, মিল ও আবাসিক হাজিরা", descEn: "Rooms, bed allocation & mess records", category: "OPERATIONS", status: "READY_SCHEMA", href: "/modules" },
  { no: "19", titleEn: "Inventory & Assets", titleBn: "ইনভেন্টরি ও সম্পদ", descBn: "স্টোর, ক্রয়াদেশ, সম্পদ ট্যাগ ও স্টক", descEn: "Stock, purchase orders & asset tagging", category: "OPERATIONS", status: "READY_SCHEMA", href: "/modules" },
  { no: "20", titleEn: "Communication & SMS", titleBn: "যোগাযোগ ও নোটিশ", descBn: "নোটিশ বোর্ড, বাংলা SMS ও নোটিফিকেশন কিউ", descEn: "Notices, Bangla SMS & alert queue", category: "PORTAL", status: "LIVE", href: "/communications" },
  { no: "21", titleEn: "Discipline & Behaviour", titleBn: "শৃঙ্খলা ও আচরণ", descBn: "ইতিবাচক আচরণ, সতর্কীকরণ ও অভিভাবক অবহিতি", descEn: "Conduct logs, warnings & recognition", category: "OPERATIONS", status: "ACTIVE_DEMO", href: "/modules" },
  { no: "22", titleEn: "Health & Medical", titleBn: "স্বাস্থ্য ও মেডিকেল", descBn: "রক্তের গ্রুপ, অ্যালার্জি ও স্বাস্থ্য রেকর্ড", descEn: "Blood group, allergies & checkup logs", category: "OPERATIONS", status: "ACTIVE_DEMO", href: "/students" },
  { no: "23", titleEn: "Certificates & Documents", titleBn: "সনদ ও ডকুমেন্ট", descBn: "টিসি, প্রশংসাপত্র, QR ভেরিফিকেশন ও প্রিন্ট", descEn: "TC, testimonial & QR verification", category: "CORE", status: "LIVE", href: "/modules?tab=certificates" },
  { no: "24", titleEn: "Event & Calendar", titleBn: "অনুষ্ঠান ও ক্যালেন্ডার", descBn: "একাডেমিক ক্যালেন্ডার ও ছুটির তালিকা", descEn: "Academic calendar & BD holidays", category: "OPERATIONS", status: "ACTIVE_DEMO", href: "/modules" },
  { no: "25", titleEn: "Co-Curricular Activities", titleBn: "সহশিক্ষা কার্যক্রম", descBn: "খেলাধুলা, ডিবেট ক্লাব, সায়েন্স ক্লাব ও পুরস্কার", descEn: "Sports, clubs, debate & awards", category: "OPERATIONS", status: "READY_SCHEMA", href: "/modules" },
  { no: "26", titleEn: "Alumni Management", titleBn: "প্রাক্তন শিক্ষার্থী", descBn: "ব্যাচ ডিরেক্টরি, পুনর্মিলনী ও অনুদান", descEn: "Former student network & donations", category: "PORTAL", status: "READY_SCHEMA", href: "/modules" },
  { no: "27", titleEn: "MIS & Business Intelligence", titleBn: "MIS ও অ্যানালিটিক্স", descBn: "এক্সিকিউটিভ ড্যাশবোর্ড ও চার্ট রিপোর্ট", descEn: "KPI dashboards & financial analytics", category: "PLATFORM", status: "LIVE", href: "/dashboard" },
  { no: "28", titleEn: "AI Education Assistant", titleBn: "AI শিক্ষা সহকারী", descBn: "ন্যাচারাল ল্যাঙ্গুয়েজ কুয়েরি, প্রশ্নপত্র ও ঝুঁকিপূর্ণ শিক্ষার্থী", descEn: "NL queries, MCQ paper & at-risk alerts", category: "PORTAL", status: "LIVE", href: "/ai-assistant" },
  { no: "29", titleEn: "Online Payment & Banking", titleBn: "অনলাইন পেমেন্ট", descBn: "bKash, Nagad, Rocket ও ব্যাংক ইন্টিগ্রেশন", descEn: "bKash, Nagad, Rocket & bank hooks", category: "FINANCE", status: "LIVE", href: "/fees" },
  { no: "30", titleEn: "Security & Audit Logs", titleBn: "নিরাপত্তা ও অডিট", descBn: "RBAC, PostgreSQL RLS ও পূর্ণাঙ্গ অডিট ট্রেইল", descEn: "RBAC, PostgreSQL RLS & audit trail", category: "PLATFORM", status: "LIVE", href: "/settings?tab=audit" },
  { no: "31", titleEn: "Multi-Institution SaaS", titleBn: "মাল্টি-প্রতিষ্ঠান SaaS", descBn: "টেন্যান্ট আইসোলেশন, প্ল্যান, MRR/ARR ও বিলিং", descEn: "Tenant isolation, plans & SaaS billing", category: "PLATFORM", status: "LIVE", href: "/saas" },
  { no: "32", titleEn: "Configuration & API", titleBn: "সেটিংস ও API", descBn: "REST API v1, Zod ভ্যালিডেশন ও ওয়েবহুক", descEn: "REST API v1, Zod schemas & webhooks", category: "PLATFORM", status: "LIVE", href: "/settings" },
];
