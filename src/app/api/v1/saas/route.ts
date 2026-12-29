import { z } from "zod";
import { withPlatformAdmin } from "@/lib/db";
import { apiOk, apiError, requireApiAuth, handleRouteError, logAudit } from "@/lib/api";

export async function GET() {
  try {
    const auth = await requireApiAuth();
    if (auth.error) return auth.error;
    if (!auth.session.isPlatformAdmin && auth.session.role !== "SAAS_SUPER_ADMIN") {
      return apiError("FORBIDDEN", "Only SaaS Super Admin can access platform console.", 403);
    }

    const data = await withPlatformAdmin(async (tx) => {
      const [tenants, plans] = await Promise.all([
        tx.tenant.findMany({
          include: {
            subscriptions: { include: { plan: true }, orderBy: { createdAt: "desc" }, take: 1 },
            institutions: { take: 1 },
            _count: { select: { students: true, employees: true, memberships: true } },
          },
          orderBy: { createdAt: "desc" },
        }),
        tx.plan.findMany({ orderBy: { monthlyPrice: "asc" } }),
      ]);

      const mrr = tenants.reduce((sum, t) => {
        if (t.status !== "ACTIVE") return sum;
        const sub = t.subscriptions[0];
        if (!sub) return sum;
        return sum + Number(sub.plan.monthlyPrice);
      }, 0);

      return {
        stats: {
          totalTenants: tenants.length,
          activeTenants: tenants.filter((t) => t.status === "ACTIVE").length,
          trialTenants: tenants.filter((t) => t.status === "TRIAL").length,
          suspendedTenants: tenants.filter((t) => t.status === "SUSPENDED").length,
          totalStudents: tenants.reduce((s, t) => s + t._count.students, 0),
          mrr,
          arr: mrr * 12,
        },
        tenants,
        plans,
      };
    });

    return apiOk(data);
  } catch (err) {
    return handleRouteError(err);
  }
}

const patchTenantSchema = z.object({
  tenantId: z.string().uuid(),
  status: z.enum(["TRIAL", "ACTIVE", "PAST_DUE", "SUSPENDED", "CLOSED"]),
});

export async function PATCH(req: Request) {
  try {
    const auth = await requireApiAuth();
    if (auth.error) return auth.error;
    if (!auth.session.isPlatformAdmin && auth.session.role !== "SAAS_SUPER_ADMIN") {
      return apiError("FORBIDDEN", "Only SaaS Super Admin can update tenants.", 403);
    }

    const parsed = patchTenantSchema.parse(await req.json());
    const updated = await withPlatformAdmin((tx) =>
      tx.tenant.update({
        where: { id: parsed.tenantId },
        data: { status: parsed.status },
      })
    );

    await logAudit({
      tenantId: parsed.tenantId,
      actorId: auth.session.userId,
      action: "TENANT_STATUS_UPDATED",
      entityType: "TENANT",
      entityId: parsed.tenantId,
      details: { status: parsed.status },
    });

    return apiOk(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}
