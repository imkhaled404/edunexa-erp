import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { calculateBDGrade, calculateOverallGPA } from "../src/lib/utils";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding EduNexa Multi-Tenant Database...");

  // 1. SaaS Plans (including AmarShikkha-inspired ৳300 Starter plan)
  const plansData = [
    {
      code: "STARTER",
      name: "Starter",
      nameBn: "স্টার্টার",
      description: "১–৫০ জন শিক্ষার্থীর ছোট স্কুল বা কোচিংয়ের জন্য",
      monthlyPrice: 300,
      annualPrice: 3000,
      maxStudents: 50,
      maxUsers: 10,
      maxCampuses: 1,
      storageGb: 2,
      features: ["Admission & SIS", "Attendance", "Fees & Receipts", "Notices & SMS"],
    },
    {
      code: "STANDARD",
      name: "Standard",
      nameBn: "স্ট্যান্ডার্ড",
      description: "পূর্ণাঙ্গ একাডেমিক, পরীক্ষা ও হিসাবরক্ষণসহ",
      monthlyPrice: 1200,
      annualPrice: 12000,
      maxStudents: 350,
      maxUsers: 40,
      maxCampuses: 1,
      storageGb: 10,
      features: ["Full Academic", "Exams & GPA", "Fees & Accounting", "Parent/Student Portal"],
    },
    {
      code: "PROFESSIONAL",
      name: "Professional",
      nameBn: "প্রফেশনাল",
      description: "বড় স্কুল ও কলেজের জন্য HR, পেরোল ও AI সহকারীসহ",
      monthlyPrice: 2500,
      annualPrice: 25000,
      maxStudents: 1200,
      maxUsers: 120,
      maxCampuses: 3,
      storageGb: 50,
      features: ["All Standard Features", "HR & Payroll", "LMS & Library", "AI Education Assistant"],
    },
    {
      code: "MADRASA",
      name: "Madrasa Special",
      nameBn: "মাদ্রাসা স্পেশাল",
      description: "এবতেদায়ী–কামিল, হিফজ ও নাজেরা ট্র্যাকিংসহ",
      monthlyPrice: 900,
      annualPrice: 9000,
      maxStudents: 500,
      maxUsers: 50,
      maxCampuses: 2,
      storageGb: 15,
      features: ["Ebtedayee to Kamil", "Hifz & Para Tracker", "Residential Hostel", "Fees & SMS"],
    },
    {
      code: "ENTERPRISE",
      name: "Enterprise",
      nameBn: "এন্টারপ্রাইজ",
      description: "একাধিক ক্যাম্পাস, কাস্টম ডোমেইন ও ডেডিকেটেড BI",
      monthlyPrice: 6000,
      annualPrice: 60000,
      maxStudents: 10000,
      maxUsers: 1000,
      maxCampuses: 20,
      storageGb: 250,
      features: ["Multi-Campus", "Custom Domain", "Advanced MIS/BI", "Priority Support & API"],
    },
  ];

  const plans: Record<string, string> = {};
  for (const p of plansData) {
    const rec = await prisma.plan.upsert({
      where: { code: p.code },
      update: p,
      create: p,
    });
    plans[p.code] = rec.id;
  }

  // Idempotency check
  const existingTenant = await prisma.tenant.findUnique({ where: { slug: "adarsha" } });
  if (existingTenant) {
    console.log("ℹ️ Seed data already exists (tenant 'adarsha' found). Skipping duplicate creation.");
    return;
  }

  const demoHash = await bcrypt.hash("EduNexa@2026", 10);

  // 2. Tenant #1 — Adarsha High School & College
  const adarsha = await prisma.tenant.create({
    data: {
      slug: "adarsha",
      name: "Adarsha High School & College",
      nameBn: "আদর্শ উচ্চ বিদ্যালয় ও কলেজ",
      status: "ACTIVE",
      themeColor: "#0B6E4F",
      defaultLang: "bn",
      primaryDomain: "adarsha.edunexa.bd",
    },
  });

  await prisma.subscription.create({
    data: {
      tenantId: adarsha.id,
      planId: plans.PROFESSIONAL,
      billingCycle: "ANNUAL",
      status: "ACTIVE",
      endsAt: new Date("2027-12-31T23:59:59Z"),
      pricePaid: 25000,
    },
  });

  const adarshaInst = await prisma.institution.create({
    data: {
      tenantId: adarsha.id,
      name: "Adarsha High School & College",
      nameBn: "আদর্শ উচ্চ বিদ্যালয় ও কলেজ",
      type: "SCHOOL_AND_COLLEGE",
      eiin: "108245",
      mpoCode: "2604011301",
      boardName: "Dhaka Education Board",
      established: "1994",
      email: "info@adarsha.edunexa.bd",
      phone: "01711-234567",
      website: "https://adarsha.edunexa.bd",
      address: "14/A Dhanmondi Road 27, Dhaka-1209",
      addressBn: "১৪/এ ধানমন্ডি রোড ২৭, ঢাকা-১২০৯",
      medium: "BILINGUAL",
      principal: "অধ্যক্ষ মো. রফিকুল ইসলাম",
    },
  });

  await prisma.campus.createMany({
    data: [
      {
        tenantId: adarsha.id,
        institutionId: adarshaInst.id,
        code: "MAIN",
        name: "Main Campus (Dhanmondi)",
        nameBn: "মূল ক্যাম্পাস (ধানমন্ডি)",
        address: "Dhanmondi, Dhaka",
        phone: "01711-234567",
        isMain: true,
      },
      {
        tenantId: adarsha.id,
        institutionId: adarshaInst.id,
        code: "BRANCH-1",
        name: "Uttara Branch",
        nameBn: "উত্তরা শাখা",
        address: "Sector 7, Uttara, Dhaka",
        phone: "01711-987654",
        isMain: false,
      },
    ],
  });

  // 3. Users & RBAC Memberships for Adarsha + SaaS Super Admin
  const superAdmin = await prisma.user.create({
    data: {
      email: "superadmin@edunexa.com",
      name: "Khaled Masud",
      nameBn: "খালেদ মাসুদ",
      phone: "01328-228266",
      passwordHash: demoHash,
      isPlatformAdmin: true,
    },
  });
  await prisma.userMembership.create({
    data: { tenantId: adarsha.id, userId: superAdmin.id, role: "SAAS_SUPER_ADMIN", isDefault: true },
  });

  const ownerUser = await prisma.user.create({
    data: {
      email: "admin@adarsha.edunexa.bd",
      name: "Md. Rafiqul Islam",
      nameBn: "অধ্যক্ষ মো. রফিকুল ইসলাম",
      phone: "01711-234567",
      passwordHash: demoHash,
    },
  });
  await prisma.userMembership.create({
    data: { tenantId: adarsha.id, userId: ownerUser.id, role: "INSTITUTION_OWNER", isDefault: true },
  });

  const teacherUser = await prisma.user.create({
    data: {
      email: "teacher@adarsha.edunexa.bd",
      name: "Farhana Yasmin",
      nameBn: "ফারহানা ইয়াসমিন",
      phone: "01712-334455",
      passwordHash: demoHash,
    },
  });
  await prisma.userMembership.create({
    data: { tenantId: adarsha.id, userId: teacherUser.id, role: "TEACHER", isDefault: true },
  });

  const accUser = await prisma.user.create({
    data: {
      email: "accountant@adarsha.edunexa.bd",
      name: "Kamrul Hasan",
      nameBn: "কামরুল হাসান",
      phone: "01713-445566",
      passwordHash: demoHash,
    },
  });
  await prisma.userMembership.create({
    data: { tenantId: adarsha.id, userId: accUser.id, role: "ACCOUNTANT", isDefault: true },
  });

  const parentUser = await prisma.user.create({
    data: {
      email: "parent@adarsha.edunexa.bd",
      name: "Abdul Karim",
      nameBn: "আব্দুল করিম",
      phone: "01819-112233",
      passwordHash: demoHash,
    },
  });
  await prisma.userMembership.create({
    data: { tenantId: adarsha.id, userId: parentUser.id, role: "GUARDIAN", isDefault: true },
  });

  const studentUser = await prisma.user.create({
    data: {
      email: "student@adarsha.edunexa.bd",
      name: "Ayan Rahman",
      nameBn: "আয়ান রহমান",
      phone: "01819-112234",
      passwordHash: demoHash,
    },
  });
  await prisma.userMembership.create({
    data: { tenantId: adarsha.id, userId: studentUser.id, role: "STUDENT", isDefault: true },
  });

  // 4. Academic Year, Classes, Sections, Subjects
  const year2026 = await prisma.academicYear.create({
    data: {
      tenantId: adarsha.id,
      name: "2026",
      startDate: new Date("2026-01-01"),
      endDate: new Date("2026-12-31"),
      isCurrent: true,
    },
  });

  const class6 = await prisma.classLevel.create({
    data: { tenantId: adarsha.id, code: "CLS-06", name: "Class 6", nameBn: "ষষ্ঠ শ্রেণি", sector: "SCHOOL", sortOrder: 6, monthlyFee: 1200, capacity: 80 },
  });
  const class9 = await prisma.classLevel.create({
    data: { tenantId: adarsha.id, code: "CLS-09", name: "Class 9", nameBn: "নবম শ্রেণি", sector: "SCHOOL", sortOrder: 9, monthlyFee: 1800, capacity: 80 },
  });
  const class10 = await prisma.classLevel.create({
    data: { tenantId: adarsha.id, code: "CLS-10", name: "Class 10 (SSC)", nameBn: "দশম শ্রেণি (এসএসসি)", sector: "SCHOOL", sortOrder: 10, monthlyFee: 2000, capacity: 80 },
  });
  const class11 = await prisma.classLevel.create({
    data: { tenantId: adarsha.id, code: "CLS-11", name: "Class 11 (HSC)", nameBn: "একাদশ শ্রেণি (এইচএসসি)", sector: "COLLEGE", sortOrder: 11, monthlyFee: 2500, capacity: 100 },
  });

  const sec6A = await prisma.section.create({
    data: { tenantId: adarsha.id, classLevelId: class6.id, name: "A", nameBn: "ক", groupName: "General", shift: "MORNING", roomNumber: "101", classTeacher: "ফারহানা ইয়াসমিন" },
  });
  const sec9Sci = await prisma.section.create({
    data: { tenantId: adarsha.id, classLevelId: class9.id, name: "A", nameBn: "ক", groupName: "Science", shift: "MORNING", roomNumber: "201", classTeacher: "মাহমুদুল হক" },
  });
  const sec10Sci = await prisma.section.create({
    data: { tenantId: adarsha.id, classLevelId: class10.id, name: "A", nameBn: "ক", groupName: "Science", shift: "DAY", roomNumber: "301", classTeacher: "ড. তানভীর আহমেদ" },
  });
  const sec11Sci = await prisma.section.create({
    data: { tenantId: adarsha.id, classLevelId: class11.id, name: "A", nameBn: "ক", groupName: "Science", shift: "DAY", roomNumber: "401", classTeacher: "নুসরাত জাহান" },
  });

  const subjBangla = await prisma.subject.create({ data: { tenantId: adarsha.id, code: "BAN", name: "Bangla", nameBn: "বাংলা", sector: "SCHOOL" } });
  const subjEng = await prisma.subject.create({ data: { tenantId: adarsha.id, code: "ENG", name: "English", nameBn: "ইংরেজি", sector: "SCHOOL" } });
  const subjMath = await prisma.subject.create({ data: { tenantId: adarsha.id, code: "MAT", name: "General Mathematics", nameBn: "সাধারণ গণিত", sector: "SCHOOL" } });
  const subjPhy = await prisma.subject.create({ data: { tenantId: adarsha.id, code: "PHY", name: "Physics", nameBn: "পদার্থবিজ্ঞান", sector: "SCHOOL" } });
  const subjICT = await prisma.subject.create({ data: { tenantId: adarsha.id, code: "ICT", name: "ICT", nameBn: "তথ্য ও যোগাযোগ প্রযুক্তি", sector: "SCHOOL" } });
  const subjHMath = await prisma.subject.create({ data: { tenantId: adarsha.id, code: "HMAT", name: "Higher Math (4th)", nameBn: "উচ্চতর গণিত (৪র্থ)", sector: "SCHOOL", isOptional: true } });

  // 5. Employees & Teachers
  const emp1 = await prisma.employee.create({
    data: {
      tenantId: adarsha.id, userId: ownerUser.id, employeeCode: "EMP-001", name: "Md. Rafiqul Islam", nameBn: "মো. রফিকুল ইসলাম",
      category: "ADMIN", designation: "Principal", department: "Administration", qualification: "M.Ed, MSc", phone: "01711-234567", basicSalary: 45000, allowances: 15000, deductions: 2500,
    },
  });
  const emp2 = await prisma.employee.create({
    data: {
      tenantId: adarsha.id, userId: teacherUser.id, employeeCode: "EMP-002", name: "Farhana Yasmin", nameBn: "ফারহানা ইয়াসমিন",
      category: "TEACHER", designation: "Senior Teacher", department: "Science", subjectArea: "Mathematics", qualification: "MSc Mathematics (DU)", phone: "01712-334455", basicSalary: 28000, allowances: 9000, deductions: 1200,
    },
  });
  const emp3 = await prisma.employee.create({
    data: {
      tenantId: adarsha.id, employeeCode: "EMP-003", name: "Dr. Tanvir Ahmed", nameBn: "ড. তানভীর আহমেদ",
      category: "TEACHER", designation: "Associate Professor", department: "Science", subjectArea: "Physics", qualification: "PhD Physics", phone: "01714-556677", basicSalary: 35000, allowances: 11000, deductions: 1500,
    },
  });
  const emp4 = await prisma.employee.create({
    data: {
      tenantId: adarsha.id, employeeCode: "EMP-004", name: "Mahmudul Haque", nameBn: "মাহমুদুল হক",
      category: "TEACHER", designation: "Assistant Teacher", department: "Languages", subjectArea: "Bangla", qualification: "MA Bangla (JU)", phone: "01715-667788", basicSalary: 22000, allowances: 7000, deductions: 800,
    },
  });
  const emp5 = await prisma.employee.create({
    data: {
      tenantId: adarsha.id, employeeCode: "EMP-005", name: "Nusrat Jahan", nameBn: "নুসরাত জাহান",
      category: "TEACHER", designation: "Lecturer", department: "ICT", subjectArea: "ICT & CS", qualification: "BSc CSE (BUET)", phone: "01716-778899", basicSalary: 26000, allowances: 8500, deductions: 1000,
    },
  });
  const emp6 = await prisma.employee.create({
    data: {
      tenantId: adarsha.id, userId: accUser.id, employeeCode: "EMP-006", name: "Kamrul Hasan", nameBn: "কামরুল হাসান",
      category: "STAFF", designation: "Chief Accountant", department: "Finance", qualification: "MCom Accounting", phone: "01713-445566", basicSalary: 24000, allowances: 7500, deductions: 900,
    },
  });

  // Class-Subject mappings
  for (const s of [
    { cls: class9.id, sub: subjBangla.id, t: emp4.id, opt: false },
    { cls: class9.id, sub: subjEng.id, t: emp2.id, opt: false },
    { cls: class9.id, sub: subjMath.id, t: emp2.id, opt: false },
    { cls: class9.id, sub: subjPhy.id, t: emp3.id, opt: false },
    { cls: class9.id, sub: subjICT.id, t: emp5.id, opt: false },
    { cls: class9.id, sub: subjHMath.id, t: emp2.id, opt: true },
    { cls: class10.id, sub: subjBangla.id, t: emp4.id, opt: false },
    { cls: class10.id, sub: subjEng.id, t: emp2.id, opt: false },
    { cls: class10.id, sub: subjMath.id, t: emp2.id, opt: false },
    { cls: class10.id, sub: subjPhy.id, t: emp3.id, opt: false },
    { cls: class10.id, sub: subjICT.id, t: emp5.id, opt: false },
  ]) {
    await prisma.classSubject.create({
      data: { tenantId: adarsha.id, classLevelId: s.cls, subjectId: s.sub, teacherId: s.t, isOptional: s.opt },
    });
  }

  // 6. Guardian & 12 Students
  const guardianKarim = await prisma.guardian.create({
    data: {
      tenantId: adarsha.id, userId: parentUser.id, name: "Abdul Karim", nameBn: "আব্দুল করিম",
      phone: "01819-112233", email: "parent@adarsha.edunexa.bd", occupation: "Businessman", address: "Dhanmondi, Dhaka",
    },
  });

  const studentDefs = [
    { no: "AD-2026-001", name: "Ayan Rahman", bn: "আয়ান রহমান", gender: "MALE" as const, blood: "B+", cls: class9, sec: sec9Sci, roll: 1, father: "Abdul Karim", mother: "Salma Begum", phone: "01819-112233", linkUser: studentUser.id, linkGuardian: true, schol: "Merit" },
    { no: "AD-2026-002", name: "Tasnia Akter", bn: "তাসনিয়া আক্তার", gender: "FEMALE" as const, blood: "O+", cls: class9, sec: sec9Sci, roll: 2, father: "Md. Saiful Islam", mother: "Nasrin Akter", phone: "01721-100201", schol: null },
    { no: "AD-2026-003", name: "Samiul Hasan", bn: "সামিউল হাসান", gender: "MALE" as const, blood: "A+", cls: class9, sec: sec9Sci, roll: 3, father: "Habibur Rahman", mother: "Fatema Khatun", phone: "01721-100202", schol: null },
    { no: "AD-2026-004", name: "Maliha Chowdhury", bn: "মালিহা চৌধুরী", gender: "FEMALE" as const, blood: "AB+", cls: class9, sec: sec9Sci, roll: 4, father: "Kamal Chowdhury", mother: "Shirin Akter", phone: "01721-100203", schol: "Stipend" },
    { no: "AD-2026-005", name: "Mehedi Hasan", bn: "মেহেদী হাসান", gender: "MALE" as const, blood: "O-", cls: class9, sec: sec9Sci, roll: 5, father: "Abul Kalam", mother: "Rasheda Begum", phone: "01721-100204", schol: null },
    { no: "AD-2026-006", name: "Nafisa Islam", bn: "নাফিসা ইসলাম", gender: "FEMALE" as const, blood: "B+", cls: class6, sec: sec6A, roll: 1, father: "Abdul Karim", mother: "Salma Begum", phone: "01819-112233", linkGuardian: true, schol: null },
    { no: "AD-2026-007", name: "Rifat Mia", bn: "রিফাত মিয়া", gender: "MALE" as const, blood: "A+", cls: class6, sec: sec6A, roll: 2, father: "Jahir Mia", mother: "Mina Begum", phone: "01721-100206", schol: null },
    { no: "AD-2026-008", name: "Sadia Sultana", bn: "সাদিয়া সুলতানা", gender: "FEMALE" as const, blood: "O+", cls: class10, sec: sec10Sci, roll: 1, father: "Mizanur Rahman", mother: "Rehena Parvin", phone: "01721-100207", schol: "Merit" },
    { no: "AD-2026-009", name: "Tanvir Hossain", bn: "তানভীর হোসেন", gender: "MALE" as const, blood: "B-", cls: class10, sec: sec10Sci, roll: 2, father: "Delwar Hossain", mother: "Amina Begum", phone: "01721-100208", schol: null },
    { no: "AD-2026-010", name: "Farzana Karim", bn: "ফারজানা করিম", gender: "FEMALE" as const, blood: "A-", cls: class10, sec: sec10Sci, roll: 3, father: "Rezaul Karim", mother: "Laila Arjuman", phone: "01721-100209", schol: null },
    { no: "AD-2026-011", name: "Imran Mahmud", bn: "ইমরান মাহমুদ", gender: "MALE" as const, blood: "O+", cls: class11, sec: sec11Sci, roll: 1, father: "Anwar Hossain", mother: "Kohinoor Begum", phone: "01721-100210", schol: "Board" },
    { no: "AD-2026-012", name: "Zarin Tasnim", bn: "জারিন তাসনিম", gender: "FEMALE" as const, blood: "AB+", cls: class11, sec: sec11Sci, roll: 2, father: "Tariqul Islam", mother: "Farida Yasmin", phone: "01721-100211", schol: null },
  ];

  const students: Array<{ id: string; name: string; bn: string; cls: typeof class9; sec: typeof sec9Sci; roll: number; no: string }> = [];
  for (const s of studentDefs) {
    const rec = await prisma.student.create({
      data: {
        tenantId: adarsha.id,
        userId: s.linkUser ?? null,
        studentNumber: s.no,
        name: s.name,
        nameBn: s.bn,
        gender: s.gender,
        bloodGroup: s.blood,
        fatherName: s.father,
        motherName: s.mother,
        guardianPhone: s.phone,
        presentAddress: "Dhaka, Bangladesh",
        scholarshipType: s.schol,
        status: "ACTIVE",
        dateOfBirth: new Date("2011-04-15"),
      },
    });
    await prisma.enrollment.create({
      data: {
        tenantId: adarsha.id,
        studentId: rec.id,
        academicYearId: year2026.id,
        classLevelId: s.cls.id,
        sectionId: s.sec.id,
        rollNo: s.roll,
        groupName: s.sec.groupName,
      },
    });
    if (s.linkGuardian) {
      await prisma.guardianLink.create({
        data: {
          tenantId: adarsha.id,
          guardianId: guardianKarim.id,
          studentId: rec.id,
          relation: "FATHER",
          isPrimary: true,
        },
      });
    }
    students.push({ id: rec.id, name: s.name, bn: s.bn, cls: s.cls, sec: s.sec, roll: s.roll, no: s.no });
  }

  // 7. Admissions Circular & Applications
  const circular = await prisma.admissionCircular.create({
    data: {
      tenantId: adarsha.id,
      title: "Admission Circular 2027 (Play to Class 11)",
      titleBn: "ভর্তি বিজ্ঞপ্তি ২০২৭ (প্লে থেকে একাদশ শ্রেণি)",
      sessionName: "2027",
      applicationFee: 300,
      deadline: new Date("2027-01-31"),
      isPublished: true,
    },
  });

  await prisma.admissionApplication.createMany({
    data: [
      { tenantId: adarsha.id, circularId: circular.id, classLevelId: class6.id, applicationNo: "APP-2027-101", applicantName: "Nabil Ahmed", applicantNameBn: "নাবিল আহমেদ", gender: "MALE", fatherName: "Sohel Ahmed", guardianPhone: "01730-111222", desiredClass: "Class 6", status: "MERIT_LIST", testScore: 86, feePaid: true },
      { tenantId: adarsha.id, circularId: circular.id, classLevelId: class9.id, applicationNo: "APP-2027-102", applicantName: "Sumaiya Rahman", applicantNameBn: "সুমাইয়া রহমান", gender: "FEMALE", fatherName: "Azizur Rahman", guardianPhone: "01730-333444", desiredClass: "Class 9", status: "APPLIED", testScore: null, feePaid: true },
      { tenantId: adarsha.id, circularId: circular.id, classLevelId: class11.id, applicationNo: "APP-2027-103", applicantName: "Rakibul Islam", applicantNameBn: "রাকিবুল ইসলাম", gender: "MALE", fatherName: "Nurul Islam", guardianPhone: "01730-555666", desiredClass: "Class 11 (HSC)", status: "VERIFIED", testScore: 79.5, feePaid: false },
    ],
  });

  // 8. Class Routine (Class 9 Science — conflict-free)
  const routineRows = [
    { day: "SUN", p: 1, s: "08:30", e: "09:15", sub: subjBangla.id, t: emp4.id, room: "201" },
    { day: "SUN", p: 2, s: "09:15", e: "10:00", sub: subjEng.id, t: emp2.id, room: "201" },
    { day: "SUN", p: 3, s: "10:15", e: "11:00", sub: subjMath.id, t: emp2.id, room: "201" },
    { day: "SUN", p: 4, s: "11:00", e: "11:45", sub: subjPhy.id, t: emp3.id, room: "Lab-1" },
    { day: "MON", p: 1, s: "08:30", e: "09:15", sub: subjPhy.id, t: emp3.id, room: "201" },
    { day: "MON", p: 2, s: "09:15", e: "10:00", sub: subjICT.id, t: emp5.id, room: "ICT-1" },
    { day: "MON", p: 3, s: "10:15", e: "11:00", sub: subjBangla.id, t: emp4.id, room: "201" },
    { day: "TUE", p: 1, s: "08:30", e: "09:15", sub: subjMath.id, t: emp2.id, room: "201" },
    { day: "TUE", p: 2, s: "09:15", e: "10:00", sub: subjHMath.id, t: emp2.id, room: "201" },
    { day: "WED", p: 1, s: "08:30", e: "09:15", sub: subjEng.id, t: emp4.id, room: "201" },
    { day: "WED", p: 2, s: "09:15", e: "10:00", sub: subjPhy.id, t: emp3.id, room: "Lab-1" },
    { day: "THU", p: 1, s: "08:30", e: "09:15", sub: subjICT.id, t: emp5.id, room: "ICT-1" },
    { day: "THU", p: 2, s: "09:15", e: "10:00", sub: subjMath.id, t: emp2.id, room: "201" },
  ];
  for (const r of routineRows) {
    await prisma.routineEntry.create({
      data: {
        tenantId: adarsha.id, sectionId: sec9Sci.id, subjectId: r.sub, teacherId: r.t,
        dayOfWeek: r.day, periodNo: r.p, startTime: r.s, endTime: r.e, roomNo: r.room,
      },
    });
  }

  // 9. Attendance Records (today + past 5 days)
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (let d = 0; d < 5; d++) {
    const dt = new Date(today);
    dt.setUTCDate(dt.getUTCDate() - d);
    for (let i = 0; i < students.length; i++) {
      const st = students[i];
      // Give Mehedi (index 4) low attendance so AI At-Risk Detection flags him!
      let status: "PRESENT" | "ABSENT" | "LATE" | "LEAVE" = "PRESENT";
      if (i === 4 && d < 3) status = "ABSENT";
      else if (i === 2 && d === 0) status = "LATE";
      else if (i === 6 && d === 1) status = "LEAVE";
      else if (i === 9 && d === 0) status = "ABSENT";
      await prisma.attendanceRecord.create({
        data: { tenantId: adarsha.id, date: dt, studentId: st.id, sectionId: st.sec.id, status, method: d === 0 ? "QR" : "MANUAL" },
      });
    }
    for (const emp of [emp1, emp2, emp3, emp4, emp5, emp6]) {
      await prisma.attendanceRecord.create({
        data: { tenantId: adarsha.id, date: dt, employeeId: emp.id, status: emp.id === emp4.id && d === 0 ? "LEAVE" : "PRESENT", method: "BIOMETRIC" },
      });
    }
  }

  // 10. Examination & Real Bangladesh GPA 5.0 Results
  const exam = await prisma.exam.create({
    data: {
      tenantId: adarsha.id, academicYearId: year2026.id, classLevelId: class9.id,
      name: "Half-Yearly Examination 2026", nameBn: "অর্ধবার্ষিক পরীক্ষা ২০২৬",
      type: "HALF_YEARLY", startDate: new Date("2026-06-15"), endDate: new Date("2026-06-28"), isPublished: true,
    },
  });

  const esBangla = await prisma.examSubject.create({ data: { tenantId: adarsha.id, examId: exam.id, subjectId: subjBangla.id, writtenMax: 70, mcqMax: 30, practicalMax: 0, fullMarks: 100, passMarks: 33, isOptional: false } });
  const esEng = await prisma.examSubject.create({ data: { tenantId: adarsha.id, examId: exam.id, subjectId: subjEng.id, writtenMax: 100, mcqMax: 0, practicalMax: 0, fullMarks: 100, passMarks: 33, isOptional: false } });
  const esMath = await prisma.examSubject.create({ data: { tenantId: adarsha.id, examId: exam.id, subjectId: subjMath.id, writtenMax: 70, mcqMax: 30, practicalMax: 0, fullMarks: 100, passMarks: 33, isOptional: false } });
  const esPhy = await prisma.examSubject.create({ data: { tenantId: adarsha.id, examId: exam.id, subjectId: subjPhy.id, writtenMax: 50, mcqMax: 25, practicalMax: 25, fullMarks: 100, passMarks: 33, isOptional: false } });
  const esHMath = await prisma.examSubject.create({ data: { tenantId: adarsha.id, examId: exam.id, subjectId: subjHMath.id, writtenMax: 50, mcqMax: 25, practicalMax: 25, fullMarks: 100, passMarks: 33, isOptional: true } });

  const class9Students = students.slice(0, 5);
  const marksMatrix = [
    [88, 84, 92, 86, 85], // Ayan - A+ (5.00)
    [82, 79, 85, 78, 80], // Tasnia - A+ (5.00 with optional bonus!)
    [68, 72, 65, 62, 70], // Samiul - A-
    [76, 80, 74, 72, 78], // Maliha - A
    [42, 38, 26, 40, 35], // Mehedi - FAIL (Math 26 -> flagged by AI At-Risk!)
  ];

  const computedResults: Array<{ studentId: string; totalMarks: number; fullMarks: number; gpa: number; letter: string; status: string; failedCount: number }> = [];
  for (let i = 0; i < class9Students.length; i++) {
    const st = class9Students[i];
    const row = marksMatrix[i];
    const esList = [
      { es: esBangla, val: row[0], opt: false },
      { es: esEng, val: row[1], opt: false },
      { es: esMath, val: row[2], opt: false },
      { es: esPhy, val: row[3], opt: false },
      { es: esHMath, val: row[4], opt: true },
    ];
    let totalMarks = 0;
    for (const item of esList) {
      const g = calculateBDGrade(item.val, 100);
      totalMarks += item.val;
      await prisma.mark.create({
        data: {
          tenantId: adarsha.id, examSubjectId: item.es.id, studentId: st.id,
          written: Math.round(item.val * 0.7), mcq: item.val - Math.round(item.val * 0.7), practical: 0,
          total: item.val, gradeLetter: g.letter, gradePoint: g.point, isVerified: true,
        },
      });
    }
    const overall = calculateOverallGPA(esList.map((x) => ({ obtained: x.val, fullMarks: 100, isOptional: x.opt })));
    computedResults.push({ studentId: st.id, totalMarks, fullMarks: 500, gpa: overall.gpa, letter: overall.letter, status: overall.status, failedCount: overall.failedCount });
  }
  computedResults.sort((a, b) => (b.status === "PASS" ? 1 : 0) - (a.status === "PASS" ? 1 : 0) || b.gpa - a.gpa || b.totalMarks - a.totalMarks);
  for (let r = 0; r < computedResults.length; r++) {
    const res = computedResults[r];
    await prisma.examResult.create({
      data: {
        tenantId: adarsha.id, examId: exam.id, studentId: res.studentId,
        totalMarks: res.totalMarks, fullMarks: res.fullMarks, gpa: res.gpa,
        gradeLetter: res.letter, resultStatus: res.status, failedCount: res.failedCount,
        meritPosition: res.status === "PASS" ? r + 1 : null,
      },
    });
  }

  // 11. Fee Structures, Invoices & Payments
  await prisma.feeStructure.createMany({
    data: [
      { tenantId: adarsha.id, classLevelId: class6.id, name: "Monthly Tuition Fee (Class 6)", nameBn: "মাসিক বেতন (ষষ্ঠ শ্রেণি)", category: "TUITION", amount: 1200, frequency: "MONTHLY" },
      { tenantId: adarsha.id, classLevelId: class9.id, name: "Monthly Tuition Fee (Class 9)", nameBn: "মাসিক বেতন (নবম শ্রেণি)", category: "TUITION", amount: 1800, frequency: "MONTHLY" },
      { tenantId: adarsha.id, classLevelId: class10.id, name: "Monthly Tuition Fee (Class 10)", nameBn: "মাসিক বেতন (দশম শ্রেণি)", category: "TUITION", amount: 2000, frequency: "MONTHLY" },
      { tenantId: adarsha.id, classLevelId: class11.id, name: "Monthly Tuition Fee (HSC)", nameBn: "মাসিক বেতন (একাদশ শ্রেণি)", category: "TUITION", amount: 2500, frequency: "MONTHLY" },
      { tenantId: adarsha.id, name: "Half-Yearly Exam Fee", nameBn: "অর্ধবার্ষিক পরীক্ষার ফি", category: "EXAM", amount: 800, frequency: "ONE_TIME" },
      { tenantId: adarsha.id, name: "Annual Session Fee", nameBn: "বার্ষিক সেশন ফি", category: "SESSION", amount: 3000, frequency: "YEARLY" },
    ],
  });

  const dueDate = new Date("2026-12-31");
  for (let i = 0; i < students.length; i++) {
    const st = students[i];
    const amt = Number(st.cls.monthlyFee) + (i % 3 === 0 ? 800 : 0);
    const invNo = `INV-2612-${String(i + 1).padStart(3, "0")}`;
    const isPaid = i < 6;
    const isPartial = i === 6 || i === 7;
    const paidAmt = isPaid ? amt : isPartial ? Math.round(amt / 2) : 0;
    const inv = await prisma.invoice.create({
      data: {
        tenantId: adarsha.id, studentId: st.id, invoiceNo: invNo,
        title: "December 2026 Tuition & Fees", titleBn: "ডিসেম্বর ২০২৬ বেতন ও ফি",
        billingMonth: "2026-12", subtotal: amt, discount: 0, lateFee: 0,
        totalAmount: amt, paidAmount: paidAmt, dueAmount: amt - paidAmt,
        dueDate, status: isPaid ? "PAID" : isPartial ? "PARTIAL" : "UNPAID",
      },
    });
    await prisma.invoiceLine.create({
      data: { tenantId: adarsha.id, invoiceId: inv.id, description: "Monthly Tuition Fee", amount: st.cls.monthlyFee },
    });
    if (i % 3 === 0) {
      await prisma.invoiceLine.create({
        data: { tenantId: adarsha.id, invoiceId: inv.id, description: "Exam Fee", amount: 800 },
      });
    }
    if (paidAmt > 0) {
      await prisma.payment.create({
        data: {
          tenantId: adarsha.id, invoiceId: inv.id, studentId: st.id,
          receiptNo: `RCP-2612-${String(i + 1).padStart(3, "0")}`,
          amount: paidAmt,
          method: i % 3 === 0 ? "BKASH" : i % 3 === 1 ? "NAGAD" : "CASH",
          transactionId: i % 3 === 0 ? `BK${882300 + i}` : i % 3 === 1 ? `NG${771200 + i}` : null,
          collectedBy: "Kamrul Hasan",
          paidAt: i < 4 ? today : new Date(Date.now() - 86400000 * (i + 1)),
        },
      });
    }
  }

  // 12. Chart of Accounts & Journal Vouchers
  const accCash = await prisma.account.create({ data: { tenantId: adarsha.id, code: "1001", name: "Cash in Hand", nameBn: "নগদ তহবিল", type: "ASSET", balance: 145000, isSystem: true } });
  const accBank = await prisma.account.create({ data: { tenantId: adarsha.id, code: "1002", name: "Islami Bank PLC", nameBn: "ইসলামী ব্যাংক পিএলসি", type: "ASSET", balance: 680000, isSystem: true } });
  const accTuition = await prisma.account.create({ data: { tenantId: adarsha.id, code: "4001", name: "Tuition & Fee Income", nameBn: "টিউশন ও ফি আয়", type: "INCOME", balance: 425000, isSystem: true } });
  const accSalary = await prisma.account.create({ data: { tenantId: adarsha.id, code: "5001", name: "Salary & Allowance Expense", nameBn: "বেতন ও ভাতা ব্যয়", type: "EXPENSE", balance: 230000, isSystem: true } });
  const accUtil = await prisma.account.create({ data: { tenantId: adarsha.id, code: "5002", name: "Electricity & Utilities", nameBn: "বিদ্যুৎ ও ইউটিলিটি ব্যয়", type: "EXPENSE", balance: 24500, isSystem: false } });

  const je1 = await prisma.journalEntry.create({
    data: { tenantId: adarsha.id, voucherNo: "RV-2612-001", type: "RECEIPT", date: today, description: "Monthly tuition & exam fee collection (bKash + Cash)", totalAmount: 29600, createdBy: "Kamrul Hasan" },
  });
  await prisma.journalLine.createMany({
    data: [
      { tenantId: adarsha.id, entryId: je1.id, accountId: accCash.id, debit: 29600, credit: 0, note: "Fee Counter" },
      { tenantId: adarsha.id, entryId: je1.id, accountId: accTuition.id, debit: 0, credit: 29600, note: "Dec Tuition" },
    ],
  });
  const je2 = await prisma.journalEntry.create({
    data: { tenantId: adarsha.id, voucherNo: "PV-2612-001", type: "PAYMENT", date: new Date(Date.now() - 86400000 * 3), description: "November Staff Salary Disbursement", totalAmount: 224100, createdBy: "Kamrul Hasan" },
  });
  await prisma.journalLine.createMany({
    data: [
      { tenantId: adarsha.id, entryId: je2.id, accountId: accSalary.id, debit: 224100, credit: 0, note: "Nov Payroll" },
      { tenantId: adarsha.id, entryId: je2.id, accountId: accBank.id, debit: 0, credit: 224100, note: "Bank Transfer" },
    ],
  });
  const je3 = await prisma.journalEntry.create({
    data: { tenantId: adarsha.id, voucherNo: "PV-2612-002", type: "PAYMENT", date: new Date(Date.now() - 86400000 * 1), description: "Campus Electricity & Internet Bill", totalAmount: 14500, createdBy: "Kamrul Hasan" },
  });
  await prisma.journalLine.createMany({
    data: [
      { tenantId: adarsha.id, entryId: je3.id, accountId: accUtil.id, debit: 14500, credit: 0 },
      { tenantId: adarsha.id, entryId: je3.id, accountId: accCash.id, debit: 0, credit: 14500 },
    ],
  });

  // 13. HR Leave Requests & Payroll Run
  await prisma.leaveRequest.createMany({
    data: [
      { tenantId: adarsha.id, employeeId: emp4.id, leaveType: "CASUAL", startDate: today, endDate: new Date(Date.now() + 86400000), days: 2, reason: "Family emergency", status: "APPROVED", approvedBy: "Md. Rafiqul Islam" },
      { tenantId: adarsha.id, employeeId: emp5.id, leaveType: "MEDICAL", startDate: new Date(Date.now() + 86400000 * 2), endDate: new Date(Date.now() + 86400000 * 3), days: 2, reason: "Medical checkup", status: "PENDING" },
    ],
  });

  const allEmps = [emp1, emp2, emp3, emp4, emp5, emp6];
  const payrollRun = await prisma.payrollRun.create({
    data: {
      tenantId: adarsha.id, month: "2026-11",
      totalGross: allEmps.reduce((s, e) => s + Number(e.basicSalary) + Number(e.allowances), 0),
      totalNet: allEmps.reduce((s, e) => s + Number(e.basicSalary) + Number(e.allowances) - Number(e.deductions), 0),
      status: "PAID", preparedBy: "Kamrul Hasan", approvedBy: "Md. Rafiqul Islam",
    },
  });
  for (const e of allEmps) {
    const net = Number(e.basicSalary) + Number(e.allowances) - Number(e.deductions);
    await prisma.payslip.create({
      data: { tenantId: adarsha.id, payrollId: payrollRun.id, employeeId: e.id, basic: e.basicSalary, allowances: e.allowances, bonus: 0, deductions: e.deductions, netPay: net, paidAt: new Date("2026-12-01") },
    });
  }

  // 14. Homework, Notices, SMS Queue, Library & Certificates
  await prisma.homework.createMany({
    data: [
      { tenantId: adarsha.id, classLevelId: class9.id, sectionId: sec9Sci.id, subjectId: subjMath.id, teacherId: emp2.id, title: "অনুশীলনী ৩.২ — বীজগাণিতিক রাশি (১–১০)", description: "খাতায় পরিষ্কারভাবে সমাধান করে আগামীকাল জমা দিতে হবে।", dueDate: new Date(Date.now() + 86400000 * 2) },
      { tenantId: adarsha.id, classLevelId: class9.id, sectionId: sec9Sci.id, subjectId: subjPhy.id, teacherId: emp3.id, title: "নিউটনের গতিসূত্র — সৃজনশীল প্রশ্ন ২টি", description: "বলের সংজ্ঞা ও ভরবেগের সংরক্ষণ সূত্রের উদাহরণসহ লিখ।", dueDate: new Date(Date.now() + 86400000 * 3) },
      { tenantId: adarsha.id, classLevelId: class6.id, sectionId: sec6A.id, subjectId: subjEng.id, teacherId: emp4.id, title: "Paragraph: My School Library", description: "Write 120 words neatly in your English exercise book.", dueDate: new Date(Date.now() + 86400000 * 1) },
    ],
  });

  await prisma.notice.createMany({
    data: [
      { tenantId: adarsha.id, title: "Annual Sports Day 2027", titleBn: "বার্ষিক ক্রীড়া প্রতিযোগিতা ২০২৭", body: "আগামী ১৫ জানুয়ারি সকাল ৯টায় বিদ্যালয়ের মাঠে বার্ষিক ক্রীড়া প্রতিযোগিতা অনুষ্ঠিত হবে। সকল শিক্ষার্থী ও অভিভাবকদের উপস্থিত থাকার অনুরোধ করা হলো।", audience: "ALL", isPinned: true, publishedBy: "অধ্যক্ষ" },
      { tenantId: adarsha.id, title: "December Tuition Fee Reminder", titleBn: "ডিসেম্বর মাসের বেতন পরিশোধের বিজ্ঞপ্তি", body: "বকেয়া বেতন ও পরীক্ষার ফি আগামী ৩১ ডিসেম্বরের মধ্যে বিকাশ/নগদ অথবা হিসাব শাখায় পরিশোধ করার জন্য অনুরোধ করা হচ্ছে।", audience: "GUARDIANS", isPinned: false, publishedBy: "হিসাব শাখা" },
      { tenantId: adarsha.id, title: "Winter Vacation Notice", titleBn: "শীতকালীন ছুটির নোটিশ", body: "আগামী ২৪ ডিসেম্বর থেকে ২ জানুয়ারি পর্যন্ত শীতকালীন অবকাশ ও বড়দিন উপলক্ষে শ্রেণি কার্যক্রম বন্ধ থাকবে।", audience: "ALL", isPinned: false, publishedBy: "অধ্যক্ষ" },
    ],
  });

  await prisma.notificationQueue.createMany({
    data: [
      { tenantId: adarsha.id, channel: "SMS", recipient: "01721-100204", message: "সম্মানিত অভিভাবক, আপনার সন্তান মেহেদী হাসান আজ বিদ্যালয়ে অনুপস্থিত ছিল। - আদর্শ উচ্চ বিদ্যালয় ও কলেজ", status: "SENT" },
      { tenantId: adarsha.id, channel: "SMS", recipient: "01721-100209", message: "ডিসেম্বর ২০২৬ মাসের বেতন ২,০০০ টাকা বকেয়া রয়েছে। অনুগ্রহ করে দ্রুত পরিশোধ করুন। - EduNexa", status: "QUEUED" },
    ],
  });

  const book1 = await prisma.libraryBook.create({
    data: { tenantId: adarsha.id, isbn: "978-984-01-1122-1", title: "পথের পাঁচালী — বিভূতিভূষণ বন্দ্যোপাধ্যায়", author: "বিভূতিভূষণ বন্দ্যোপাধ্যায়", category: "Literature", totalCopies: 8, available: 7 },
  });
  await prisma.libraryBook.createMany({
    data: [
      { tenantId: adarsha.id, isbn: "978-984-01-2233-2", title: "Higher Mathematics Part 1 (NCTB)", author: "NCTB Bangladesh", category: "Academic", totalCopies: 15, available: 15 },
      { tenantId: adarsha.id, isbn: "978-984-01-3344-3", title: "পদার্থবিজ্ঞান — একাদশ শ্রেণি", author: "ড. শাহজাহান তপন", category: "Science", totalCopies: 10, available: 10 },
    ],
  });
  await prisma.libraryLoan.create({
    data: { tenantId: adarsha.id, bookId: book1.id, studentId: students[0].id, dueDate: new Date(Date.now() + 86400000 * 7) },
  });

  await prisma.certificateRecord.create({
    data: {
      tenantId: adarsha.id, studentId: students[0].id, type: "BONAFIDE",
      serialNo: "CERT-2026-001", verifyCode: "EDX-AD-2026-8841", remarks: "Regular student of Class 9 Science", issuedBy: "Md. Rafiqul Islam",
    },
  });

  await prisma.auditEvent.create({
    data: {
      tenantId: adarsha.id, actorId: ownerUser.id, action: "SEED_INITIALIZED",
      entityType: "TENANT", entityId: adarsha.id, details: { message: "Initial demo institution provisioned" },
    },
  });

  // 15. Tenant #2 — Darul Ulum Noorani & Dakhil Madrasa (Proving Multi-Tenant + Madrasa!)
  const madrasa = await prisma.tenant.create({
    data: {
      slug: "noor-madrasa",
      name: "Darul Ulum Noorani & Dakhil Madrasa",
      nameBn: "দারুল উলুম নূরানী ও দাখিল মাদ্রাসা",
      status: "ACTIVE",
      themeColor: "#047857",
      defaultLang: "bn",
      primaryDomain: "noor.edunexa.bd",
    },
  });

  await prisma.subscription.create({
    data: {
      tenantId: madrasa.id, planId: plans.MADRASA, billingCycle: "MONTHLY", status: "ACTIVE",
      endsAt: new Date("2027-01-31T23:59:59Z"), pricePaid: 900,
    },
  });

  await prisma.institution.create({
    data: {
      tenantId: madrasa.id, name: "Darul Ulum Noorani & Dakhil Madrasa", nameBn: "দারুল উলুম নূরানী ও দাখিল মাদ্রাসা",
      type: "MADRASA", eiin: "134512", boardName: "Bangladesh Madrasah Education Board", established: "2002",
      email: "info@noormadrasa.edunexa.bd", phone: "01811-554433", address: "Agrabad, Chattogram", addressBn: "আগ্রাবাদ, চট্টগ্রাম",
      medium: "ARABIC", principal: "মাওলানা মুফতি আব্দুল্লাহ আল-মামুন",
    },
  });

  const madrasaOwner = await prisma.user.create({
    data: {
      email: "principal@noormadrasa.edunexa.bd", name: "Mawlana Abdullah Al-Mamun", nameBn: "মাওলানা আব্দুল্লাহ আল-মামুন",
      phone: "01811-554433", passwordHash: demoHash,
    },
  });
  await prisma.userMembership.create({
    data: { tenantId: madrasa.id, userId: madrasaOwner.id, role: "INSTITUTION_OWNER", isDefault: true },
  });

  const mYear = await prisma.academicYear.create({
    data: { tenantId: madrasa.id, name: "2026", startDate: new Date("2026-01-01"), endDate: new Date("2026-12-31"), isCurrent: true },
  });
  const hifzCls = await prisma.classLevel.create({
    data: { tenantId: madrasa.id, code: "HIFZ", name: "Hifz Department", nameBn: "হিফজ বিভাগ", sector: "MADRASA", sortOrder: 1, monthlyFee: 1000 },
  });
  const dakhilCls = await prisma.classLevel.create({
    data: { tenantId: madrasa.id, code: "DAKHIL-10", name: "Dakhil Class 10", nameBn: "দাখিল দশম শ্রেণি", sector: "MADRASA", sortOrder: 10, monthlyFee: 1500 },
  });
  const mSec = await prisma.section.create({
    data: { tenantId: madrasa.id, classLevelId: hifzCls.id, name: "A", nameBn: "ক", groupName: "Hifz", shift: "MORNING", roomNumber: "H-1" },
  });
  await prisma.section.create({
    data: { tenantId: madrasa.id, classLevelId: dakhilCls.id, name: "A", nameBn: "ক", groupName: "General", shift: "DAY", roomNumber: "D-1" },
  });

  const mStudent1 = await prisma.student.create({
    data: { tenantId: madrasa.id, studentNumber: "NM-2026-001", name: "Muhammad Yusuf", nameBn: "মুহাম্মদ ইউসুফ", gender: "MALE", bloodGroup: "O+", fatherName: "Hafiz Ismail", guardianPhone: "01822-334455", status: "ACTIVE" },
  });
  const mStudent2 = await prisma.student.create({
    data: { tenantId: madrasa.id, studentNumber: "NM-2026-002", name: "Abdulah Bin Omar", nameBn: "আব্দুল্লাহ বিন ওমর", gender: "MALE", bloodGroup: "A+", fatherName: "Omar Faruq", guardianPhone: "01822-334466", status: "ACTIVE" },
  });
  await prisma.enrollment.createMany({
    data: [
      { tenantId: madrasa.id, studentId: mStudent1.id, academicYearId: mYear.id, classLevelId: hifzCls.id, sectionId: mSec.id, rollNo: 1, groupName: "Hifz" },
      { tenantId: madrasa.id, studentId: mStudent2.id, academicYearId: mYear.id, classLevelId: hifzCls.id, sectionId: mSec.id, rollNo: 2, groupName: "Hifz" },
    ],
  });

  // Hifz tracker records (also seed one in Adarsha for demoing the Madrasa tab inside default view!)
  await prisma.hifzProgress.createMany({
    data: [
      { tenantId: madrasa.id, studentId: mStudent1.id, department: "HIFZ", paraNumber: 12, surahName: "সুরা ইউসুফ", ayahRange: "১–২৫", sabaqStatus: "EXCELLENT", tajweedNote: "মাখরাজ ও গুন্নাহ চমৎকার", assessedBy: "হাফেজ মো. ইবরাহীম" },
      { tenantId: madrasa.id, studentId: mStudent2.id, department: "NAZERA", paraNumber: 5, surahName: "সুরা নিসা", ayahRange: "৪০–৬০", sabaqStatus: "GOOD", tajweedNote: "মাদ্দে মুত্তাসিল আরও অনুশীলন দরকার", assessedBy: "হাফেজ মো. ইবরাহীম" },
      { tenantId: adarsha.id, studentId: students[0].id, department: "NAZERA", paraNumber: 3, surahName: "সুরা আল-ইমরান", ayahRange: "১–৩০", sabaqStatus: "EXCELLENT", tajweedNote: "তাজবিদসহ সুন্দর তিলাওয়াত", assessedBy: "মাওলানা ফারুক" },
    ],
  });

  console.log("✅ Seed completed successfully!");
  console.log("   Demo Password (all accounts): EduNexa@2026");
  console.log("   - Institution Admin: admin@adarsha.edunexa.bd");
  console.log("   - Teacher: teacher@adarsha.edunexa.bd");
  console.log("   - Accountant: accountant@adarsha.edunexa.bd");
  console.log("   - Parent: parent@adarsha.edunexa.bd");
  console.log("   - Student: student@adarsha.edunexa.bd");
  console.log("   - Madrasa Tenant Admin: principal@noormadrasa.edunexa.bd");
  console.log("   - SaaS Super Admin: superadmin@edunexa.com");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
