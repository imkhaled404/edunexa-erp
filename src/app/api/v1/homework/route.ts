import { z } from "zod";
import { withTenant } from "@/lib/db";
import { apiOk, requireApiAuth, handleRouteError } from "@/lib/api";

export async function GET() {
  try {
    const auth = await requireApiAuth();
    if (auth.error) return auth.error;
    const { tenantId } = auth.session;

    const data = await withTenant(tenantId, async (tx) => {
      const [homeworks, classes, subjects] = await Promise.all([
        tx.homework.findMany({
          where: { tenantId },
          include: { classLevel: true, section: true, subject: true, teacher: true },
          orderBy: { dueDate: "asc" },
        }),
        tx.classLevel.findMany({ where: { tenantId }, include: { sections: true }, orderBy: { sortOrder: "asc" } }),
        tx.subject.findMany({ where: { tenantId }, orderBy: { name: "asc" } }),
      ]);
      return { homeworks, classes, subjects };
    });

    return apiOk(data);
  } catch (err) {
    return handleRouteError(err);
  }
}

const createHomeworkSchema = z.object({
  classLevelId: z.string().uuid(),
  subjectId: z.string().uuid(),
  title: z.string().min(2),
  description: z.string().min(2),
  dueDate: z.string(),
});

export async function POST(req: Request) {
  try {
    const auth = await requireApiAuth("homework.create");
    if (auth.error) return auth.error;
    const { tenantId, userId } = auth.session;
    const parsed = createHomeworkSchema.parse(await req.json());

    const created = await withTenant(tenantId, async (tx) => {
      const emp = await tx.employee.findFirst({ where: { tenantId, userId } });
      return tx.homework.create({
        data: {
          tenantId,
          classLevelId: parsed.classLevelId,
          subjectId: parsed.subjectId,
          teacherId: emp?.id ?? null,
          title: parsed.title,
          description: parsed.description,
          dueDate: new Date(parsed.dueDate),
        },
        include: { classLevel: true, subject: true },
      });
    });

    return apiOk(created, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
