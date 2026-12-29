import { z } from "zod";
import { prisma } from "@/lib/db";
import { verifyPassword, setSessionCookie } from "@/lib/auth";
import { apiOk, apiError, handleRouteError, logAudit } from "@/lib/api";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
  tenantSlug: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, password, tenantSlug } = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: {
        memberships: {
          where: { isActive: true },
          include: { tenant: true },
          orderBy: { isDefault: "desc" },
        },
      },
    });

    if (!user || !user.isActive) {
      return apiError("INVALID_CREDENTIALS", "ইমেইল বা পাসওয়ার্ড সঠিক নয়।", 401);
    }

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      return apiError("INVALID_CREDENTIALS", "ইমেইল বা পাসওয়ার্ড সঠিক নয়।", 401);
    }

    let membership = user.memberships[0];
    if (tenantSlug) {
      const matched = user.memberships.find((m) => m.tenant.slug === tenantSlug);
      if (matched) membership = matched;
    }

    if (!membership) {
      return apiError("NO_TENANT", "কোনো প্রতিষ্ঠানের সাথে এই অ্যাকাউন্ট যুক্ত নয়।", 403);
    }

    if (membership.tenant.status === "SUSPENDED" && !user.isPlatformAdmin) {
      return apiError("TENANT_SUSPENDED", "এই প্রতিষ্ঠানের সাবস্ক্রিপশন স্থগিত করা হয়েছে।", 403);
    }

    const sessionPayload = {
      userId: user.id,
      email: user.email,
      name: user.name,
      nameBn: user.nameBn,
      tenantId: membership.tenantId,
      tenantSlug: membership.tenant.slug,
      tenantName: membership.tenant.name,
      tenantNameBn: membership.tenant.nameBn,
      role: membership.role,
      isPlatformAdmin: user.isPlatformAdmin,
    };

    await setSessionCookie(sessionPayload);
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await logAudit({
      tenantId: membership.tenantId,
      actorId: user.id,
      action: "AUTH_LOGIN",
      entityType: "USER",
      entityId: user.id,
      details: { role: membership.role },
    });

    return apiOk({ user: sessionPayload });
  } catch (err) {
    return handleRouteError(err);
  }
}
