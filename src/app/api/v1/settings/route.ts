import { z } from "zod";
import { withTenant } from "@/lib/db";
import { apiOk, requireApiAuth, handleRouteError, logAudit } from "@/lib/api";

export async function GET() {
  try {
    const auth = await requireApiAuth();
    if (auth.error) return auth.error;
    const { tenantId } = auth.session;

    const data = await withTenant(tenantId, async (tx) => {
      const [tenant, institution, campuses, academicYears, memberships, auditEvents] =
        await Promise.all([
          tx.tenant.findUnique({ where: { id: tenantId } }),
          tx.institution.findFirst({ where: { tenantId } }),
          tx.campus.findMany({ where: { tenantId }, orderBy: { isMain: "desc" } }),
          tx.academicYear.findMany({ where: { tenantId }, orderBy: { startDate: "desc" } }),
          tx.userMembership.findMany({
            where: { tenantId },
            include: { user: { select: { id: true, name: true, nameBn: true, email: true, phone: true, lastLoginAt: true } } },
          }),
          tx.auditEvent.findMany({
            where: { tenantId },
            include: { actor: { select: { name: true, email: true } } },
            orderBy: { createdAt: "desc" },
            take: 30,
          }),
        ]);
      return { tenant, institution, campuses, academicYears, memberships, auditEvents };
    });

    return apiOk(data);
  } catch (err) {
    return handleRouteError(err);
  }
}

const instSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(2),
  nameBn: z.string().min(2),
  type: z.enum(["SCHOOL", "COLLEGE", "MADRASA", "SCHOOL_AND_COLLEGE", "KINDERGARTEN", "TECHNICAL", "COACHING"]),
  eiin: z.string().optional().nullable(),
  mpoCode: z.string().optional().nullable(),
  boardName: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  addressBn: z.string().optional().nullable(),
  principal: z.string().optional().nullable(),
});

export async function PATCH(req: Request) {
  try {
    const auth = await requireApiAuth("settings.manage");
    if (auth.error) return auth.error;
    const { tenantId, userId } = auth.session;

    const parsed = instSchema.parse(await req.json());
    const updated = await withTenant(tenantId, async (tx) => {
      const inst = await tx.institution.update({
        where: { id: parsed.id },
        data: {
          name: parsed.name,
          nameBn: parsed.nameBn,
          type: parsed.type,
          eiin: parsed.eiin ?? null,
          mpoCode: parsed.mpoCode ?? null,
          boardName: parsed.boardName ?? null,
          phone: parsed.phone ?? null,
          email: parsed.email ?? null,
          addressBn: parsed.addressBn ?? null,
          principal: parsed.principal ?? null,
        },
      });
      await tx.tenant.update({
        where: { id: tenantId },
        data: { name: parsed.name, nameBn: parsed.nameBn },
      });
      return inst;
    });

    await logAudit({
      tenantId,
      actorId: userId,
      action: "INSTITUTION_UPDATED",
      entityType: "INSTITUTION",
      entityId: updated.id,
    });

    return apiOk(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}
