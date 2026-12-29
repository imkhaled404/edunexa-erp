import { z } from "zod";
import { prisma, withTenant } from "@/lib/db";
import { apiOk, apiError, handleRouteError } from "@/lib/api";
import { generateReceiptCode } from "@/lib/utils";

const publicApplySchema = z.object({
  tenantSlug: z.string().min(2).default("adarsha"),
  applicantName: z.string().min(2),
  applicantNameBn: z.string().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).default("MALE"),
  fatherName: z.string().min(2),
  motherName: z.string().optional(),
  guardianPhone: z.string().min(6),
  address: z.string().optional(),
  previousSchool: z.string().optional(),
  desiredClass: z.string().min(1),
  birthRegNo: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const parsed = publicApplySchema.parse(await req.json());
    const tenant = await prisma.tenant.findUnique({ where: { slug: parsed.tenantSlug } });
    if (!tenant || tenant.status === "SUSPENDED") {
      return apiError("NOT_FOUND", "প্রতিষ্ঠানটি পাওয়া যায়নি।", 404);
    }

    const created = await withTenant(tenant.id, async (tx) => {
      const circular = await tx.admissionCircular.findFirst({
        where: { tenantId: tenant.id, isPublished: true },
      });
      return tx.admissionApplication.create({
        data: {
          tenantId: tenant.id,
          circularId: circular?.id ?? null,
          applicationNo: generateReceiptCode("APP"),
          applicantName: parsed.applicantName,
          applicantNameBn: parsed.applicantNameBn || parsed.applicantName,
          gender: parsed.gender,
          fatherName: parsed.fatherName,
          motherName: parsed.motherName,
          guardianPhone: parsed.guardianPhone,
          address: parsed.address,
          previousSchool: parsed.previousSchool,
          desiredClass: parsed.desiredClass,
          birthRegNo: parsed.birthRegNo,
          status: "APPLIED",
        },
        select: { id: true, applicationNo: true, desiredClass: true, applicantName: true, status: true },
      });
    });

    return apiOk({ application: created, institutionName: tenant.nameBn || tenant.name }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("verify")?.trim();
  if (!code) return apiError("MISSING_CODE", "Verification code required.", 400);
  const cert = await prisma.certificateRecord.findUnique({
    where: { verifyCode: code },
    select: {
      serialNo: true,
      verifyCode: true,
      type: true,
      issuedAt: true,
      remarks: true,
      student: { select: { name: true, nameBn: true, studentNumber: true } },
      tenant: { select: { name: true, nameBn: true } },
    },
  });
  if (!cert) return apiError("NOT_FOUND", "সার্টিফিকেট কোডটি পাওয়া যায়নি।", 404);
  return apiOk(cert);
}
