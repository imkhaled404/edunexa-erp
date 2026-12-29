import { z } from "zod";
import { withTenant } from "@/lib/db";
import { apiOk, requireApiAuth, handleRouteError, logAudit } from "@/lib/api";

export async function GET() {
  try {
    const auth = await requireApiAuth();
    if (auth.error) return auth.error;
    const { tenantId } = auth.session;

    const data = await withTenant(tenantId, async (tx) => {
      const [notices, notifications] = await Promise.all([
        tx.notice.findMany({
          where: { tenantId },
          orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }],
        }),
        tx.notificationQueue.findMany({
          where: { tenantId },
          orderBy: { createdAt: "desc" },
          take: 40,
        }),
      ]);
      return { notices, notifications };
    });

    return apiOk(data);
  } catch (err) {
    return handleRouteError(err);
  }
}

const commSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("notice"),
    title: z.string().min(2),
    titleBn: z.string().optional(),
    body: z.string().min(5),
    audience: z.enum(["ALL", "TEACHERS", "STUDENTS", "GUARDIANS", "STAFF"]).default("ALL"),
    isPinned: z.boolean().default(false),
  }),
  z.object({
    kind: z.literal("sms"),
    channel: z.enum(["SMS", "EMAIL", "PUSH", "WHATSAPP"]).default("SMS"),
    recipient: z.string().min(4),
    message: z.string().min(3),
  }),
]);

export async function POST(req: Request) {
  try {
    const auth = await requireApiAuth("notices.manage");
    if (auth.error) return auth.error;
    const { tenantId, userId, nameBn, name } = auth.session;
    const parsed = commSchema.parse(await req.json());

    const result = await withTenant(tenantId, async (tx) => {
      if (parsed.kind === "notice") {
        return tx.notice.create({
          data: {
            tenantId,
            title: parsed.title,
            titleBn: parsed.titleBn || parsed.title,
            body: parsed.body,
            audience: parsed.audience,
            isPinned: parsed.isPinned,
            publishedBy: nameBn || name,
          },
        });
      }
      return tx.notificationQueue.create({
        data: {
          tenantId,
          channel: parsed.channel,
          recipient: parsed.recipient,
          message: parsed.message,
          status: "QUEUED",
        },
      });
    });

    await logAudit({
      tenantId,
      actorId: userId,
      action: parsed.kind === "notice" ? "NOTICE_PUBLISHED" : "NOTIFICATION_QUEUED",
      entityType: parsed.kind.toUpperCase(),
      entityId: result.id,
    });

    return apiOk(result, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
