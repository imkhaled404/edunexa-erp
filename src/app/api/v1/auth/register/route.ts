import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { apiOk, apiError, handleRouteError, logAudit } from "@/lib/api";

const registerSchema = z.object({
  institutionName: z.string().min(2),
  institutionNameBn: z.string().optional(),
  institutionType: z
    .enum([
      "SCHOOL",
      "COLLEGE",
      "MADRASA",
      "QAWMI_MADRASA",
      "SCHOOL_AND_COLLEGE",
      "KINDERGARTEN",
      "TECHNICAL",
      "COACHING",
    ])
    .default("SCHOOL"),
  slug: z.string().optional(),
  district: z.string().optional(),
  ownerName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(6),
  password: z.string().min(6),
  planCode: z
    .enum(["STARTER", "STANDARD", "PROFESSIONAL", "MADRASA", "ENTERPRISE"])
    .default("STARTER"),
});

function getDefaultClasses(type: string) {
  if (type === "MADRASA") {
    return [
      { code: "EBT-01", name: "Ebtedayee 1", nameBn: "ইবতেদায়ী ১ম", sector: "MADRASA" as const, sortOrder: 1, monthlyFee: 500 },
      { code: "DAK-06", name: "Dakhil 6", nameBn: "দাখিল ৬ষ্ঠ", sector: "MADRASA" as const, sortOrder: 6, monthlyFee: 800 },
      { code: "DAK-10", name: "Dakhil 10", nameBn: "দাখিল ১০ম", sector: "MADRASA" as const, sortOrder: 10, monthlyFee: 1200 },
      { code: "ALIM-11", name: "Alim 1st Year", nameBn: "আলিম ১ম বর্ষ", sector: "MADRASA" as const, sortOrder: 11, monthlyFee: 1500 },
    ];
  }
  if (type === "QAWMI_MADRASA") {
    return [
      { code: "NOORANI", name: "Noorani", nameBn: "নূরানী বিভাগ", sector: "MADRASA" as const, sortOrder: 1, monthlyFee: 500 },
      { code: "NAZERA", name: "Nazera", nameBn: "নাজেরা বিভাগ", sector: "MADRASA" as const, sortOrder: 2, monthlyFee: 600 },
      { code: "HIFZ", name: "Hifz Department", nameBn: "হিফজ বিভাগ", sector: "MADRASA" as const, sortOrder: 3, monthlyFee: 1000 },
      { code: "KITAB", name: "Kitab Department", nameBn: "কিতাব বিভাগ", sector: "MADRASA" as const, sortOrder: 4, monthlyFee: 1200 },
    ];
  }
  if (type === "KINDERGARTEN") {
    return [
      { code: "PLAY", name: "Play", nameBn: "প্লে", sector: "KINDERGARTEN" as const, sortOrder: 0, monthlyFee: 1000 },
      { code: "NURSERY", name: "Nursery", nameBn: "নার্সারি", sector: "KINDERGARTEN" as const, sortOrder: 1, monthlyFee: 1100 },
      { code: "KG", name: "KG", nameBn: "কেজি", sector: "KINDERGARTEN" as const, sortOrder: 2, monthlyFee: 1200 },
      { code: "CLS-01", name: "Class 1", nameBn: "প্রথম শ্রেণি", sector: "KINDERGARTEN" as const, sortOrder: 3, monthlyFee: 1200 },
      { code: "CLS-05", name: "Class 5", nameBn: "পঞ্চম শ্রেণি", sector: "KINDERGARTEN" as const, sortOrder: 7, monthlyFee: 1500 },
    ];
  }
  if (type === "COLLEGE") {
    return [
      { code: "HSC-11", name: "Class 11 (HSC)", nameBn: "একাদশ শ্রেণি", sector: "COLLEGE" as const, sortOrder: 11, monthlyFee: 2000 },
      { code: "HSC-12", name: "Class 12 (HSC)", nameBn: "দ্বাদশ শ্রেণি", sector: "COLLEGE" as const, sortOrder: 12, monthlyFee: 2200 },
    ];
  }
  if (type === "SCHOOL_AND_COLLEGE") {
    return [
      { code: "CLS-06", name: "Class 6", nameBn: "ষষ্ঠ শ্রেণি", sector: "SCHOOL" as const, sortOrder: 6, monthlyFee: 1200 },
      { code: "CLS-09", name: "Class 9", nameBn: "নবম শ্রেণি", sector: "SCHOOL" as const, sortOrder: 9, monthlyFee: 1600 },
      { code: "CLS-10", name: "Class 10", nameBn: "দশম শ্রেণি", sector: "SCHOOL" as const, sortOrder: 10, monthlyFee: 1800 },
      { code: "HSC-11", name: "Class 11 (HSC)", nameBn: "একাদশ শ্রেণি", sector: "COLLEGE" as const, sortOrder: 11, monthlyFee: 2400 },
    ];
  }
  return [
    { code: "CLS-06", name: "Class 6", nameBn: "ষষ্ঠ শ্রেণি", sector: "SCHOOL" as const, sortOrder: 6, monthlyFee: 1000 },
    { code: "CLS-07", name: "Class 7", nameBn: "সপ্তম শ্রেণি", sector: "SCHOOL" as const, sortOrder: 7, monthlyFee: 1100 },
    { code: "CLS-08", name: "Class 8", nameBn: "অষ্টম শ্রেণি", sector: "SCHOOL" as const, sortOrder: 8, monthlyFee: 1200 },
    { code: "CLS-09", name: "Class 9", nameBn: "নবম শ্রেণি", sector: "SCHOOL" as const, sortOrder: 9, monthlyFee: 1500 },
    { code: "CLS-10", name: "Class 10", nameBn: "দশম শ্রেণি", sector: "SCHOOL" as const, sortOrder: 10, monthlyFee: 1600 },
  ];
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.parse(body);
    const email = parsed.email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return apiError("EMAIL_EXISTS", "এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট খোলা হয়েছে।", 409);
    }

    const plan = await prisma.plan.findUnique({ where: { code: parsed.planCode } });
    if (!plan) {
      return apiError("PLAN_NOT_FOUND", "Selected SaaS plan not found.", 404);
    }

    const requestedSlug = (parsed.slug || parsed.institutionName)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 36);
    const slugBase = requestedSlug.length >= 3 ? requestedSlug : "inst";
    const slugExists = await prisma.tenant.findUnique({ where: { slug: slugBase } });
    const slug = slugExists ? `${slugBase}-${Math.floor(100 + Math.random() * 900)}` : slugBase;
    const dbInstType = parsed.institutionType === "QAWMI_MADRASA" ? "MADRASA" : parsed.institutionType;
    const passwordHash = await hashPassword(parsed.password);

    const created = await prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          slug,
          name: parsed.institutionName,
          nameBn: parsed.institutionNameBn || parsed.institutionName,
          status: "TRIAL",
          defaultLang: "bn",
          primaryDomain: `${slug}.edunexa.bd`,
        },
      });

      await tx.subscription.create({
        data: {
          tenantId: tenant.id,
          planId: plan.id,
          billingCycle: "MONTHLY",
          status: "TRIAL",
          endsAt: new Date(Date.now() + 7 * 86400000),
          pricePaid: 0,
        },
      });

      const inst = await tx.institution.create({
        data: {
          tenantId: tenant.id,
          name: parsed.institutionName,
          nameBn: parsed.institutionNameBn || parsed.institutionName,
          type: dbInstType,
          email,
          phone: parsed.phone,
          addressBn: parsed.district || "বাংলাদেশ",
          principal: parsed.ownerName,
          medium: parsed.institutionType === "QAWMI_MADRASA" || parsed.institutionType === "MADRASA" ? "ARABIC" : "BILINGUAL",
        },
      });

      await tx.campus.create({
        data: {
          tenantId: tenant.id,
          institutionId: inst.id,
          code: "MAIN",
          name: "Main Campus",
          nameBn: "মূল ক্যাম্পাস",
          address: parsed.district || "বাংলাদেশ",
          phone: parsed.phone,
          isMain: true,
        },
      });

      await tx.academicYear.create({
        data: {
          tenantId: tenant.id,
          name: String(new Date().getFullYear()),
          startDate: new Date(`${new Date().getFullYear()}-01-01`),
          endDate: new Date(`${new Date().getFullYear()}-12-31`),
          isCurrent: true,
        },
      });

      // Auto-provision default academic classes & Section A by Institution Type
      const starterClasses = getDefaultClasses(parsed.institutionType);
      for (const cls of starterClasses) {
        const createdCls = await tx.classLevel.create({
          data: { tenantId: tenant.id, ...cls },
        });
        await tx.section.create({
          data: {
            tenantId: tenant.id,
            classLevelId: createdCls.id,
            name: "A",
            nameBn: "ক",
            groupName: parsed.institutionType === "QAWMI_MADRASA" ? "Hifz" : "General",
            shift: "MORNING",
          },
        });
      }

      // Default Chart of Accounts
      await tx.account.createMany({
        data: [
          { tenantId: tenant.id, code: "1001", name: "Cash in Hand", nameBn: "নগদ তহবিল", type: "ASSET", isSystem: true },
          { tenantId: tenant.id, code: "1002", name: "Bank Account", nameBn: "ব্যাংক হিসাব", type: "ASSET", isSystem: true },
          { tenantId: tenant.id, code: "4001", name: "Tuition & Fee Income", nameBn: "টিউশন ও ফি আয়", type: "INCOME", isSystem: true },
          { tenantId: tenant.id, code: "5001", name: "Salary Expense", nameBn: "বেতন ও ভাতা ব্যয়", type: "EXPENSE", isSystem: true },
        ],
      });

      const user = await tx.user.create({
        data: {
          email,
          phone: parsed.phone,
          name: parsed.ownerName,
          nameBn: parsed.ownerName,
          passwordHash,
        },
      });

      await tx.userMembership.create({
        data: {
          tenantId: tenant.id,
          userId: user.id,
          role: "INSTITUTION_OWNER",
          isDefault: true,
        },
      });

      return { tenant, user };
    });

    const sessionPayload = {
      userId: created.user.id,
      email: created.user.email,
      name: created.user.name,
      nameBn: created.user.nameBn,
      tenantId: created.tenant.id,
      tenantSlug: created.tenant.slug,
      tenantName: created.tenant.name,
      tenantNameBn: created.tenant.nameBn,
      role: "INSTITUTION_OWNER" as const,
      isPlatformAdmin: false,
    };

    await setSessionCookie(sessionPayload);
    await logAudit({
      tenantId: created.tenant.id,
      actorId: created.user.id,
      action: "TENANT_ONBOARDED",
      entityType: "TENANT",
      entityId: created.tenant.id,
      details: { planCode: parsed.planCode, type: parsed.institutionType, slug },
    });

    return apiOk({ user: sessionPayload }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
