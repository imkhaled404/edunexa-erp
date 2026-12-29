import { z } from "zod";
import { withTenant } from "@/lib/db";
import { apiOk, apiError, requireApiAuth, handleRouteError, logAudit } from "@/lib/api";

export async function GET() {
  try {
    const auth = await requireApiAuth("hr.read");
    if (auth.error) return auth.error;
    const { tenantId } = auth.session;

    const data = await withTenant(tenantId, async (tx) => {
      const [employees, leaveRequests, payrollRuns] = await Promise.all([
        tx.employee.findMany({ where: { tenantId }, orderBy: { employeeCode: "asc" } }),
        tx.leaveRequest.findMany({
          where: { tenantId },
          include: { employee: true },
          orderBy: { createdAt: "desc" },
        }),
        tx.payrollRun.findMany({
          where: { tenantId },
          include: { payslips: { include: { employee: true } } },
          orderBy: { month: "desc" },
        }),
      ]);
      return { employees, leaveRequests, payrollRuns };
    });

    return apiOk(data);
  } catch (err) {
    return handleRouteError(err);
  }
}

const hrActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_employee"),
    name: z.string().min(2),
    nameBn: z.string().min(2),
    category: z.enum(["TEACHER", "STAFF", "ADMIN"]).default("TEACHER"),
    designation: z.string().min(2),
    department: z.string().default("Academic"),
    subjectArea: z.string().optional(),
    qualification: z.string().optional(),
    phone: z.string().min(6),
    basicSalary: z.coerce.number().min(0),
    allowances: z.coerce.number().min(0).default(0),
    deductions: z.coerce.number().min(0).default(0),
  }),
  z.object({
    action: z.literal("leave_decision"),
    leaveId: z.string().uuid(),
    status: z.enum(["APPROVED", "REJECTED"]),
  }),
  z.object({
    action: z.literal("run_payroll"),
    month: z.string().min(7),
    festivalBonusPct: z.coerce.number().min(0).max(100).default(0),
  }),
]);

export async function POST(req: Request) {
  try {
    const auth = await requireApiAuth("hr.manage");
    if (auth.error) return auth.error;
    const { tenantId, userId, name } = auth.session;

    const parsed = hrActionSchema.parse(await req.json());

    const result = await withTenant(tenantId, async (tx) => {
      if (parsed.action === "create_employee") {
        const count = await tx.employee.count({ where: { tenantId } });
        return tx.employee.create({
          data: {
            tenantId,
            employeeCode: `EMP-${String(count + 1).padStart(3, "0")}`,
            name: parsed.name,
            nameBn: parsed.nameBn,
            category: parsed.category,
            designation: parsed.designation,
            department: parsed.department,
            subjectArea: parsed.subjectArea,
            qualification: parsed.qualification,
            phone: parsed.phone,
            basicSalary: parsed.basicSalary,
            allowances: parsed.allowances,
            deductions: parsed.deductions,
          },
        });
      }

      if (parsed.action === "leave_decision") {
        return tx.leaveRequest.update({
          where: { id: parsed.leaveId },
          data: { status: parsed.status, approvedBy: name },
        });
      }

      if (parsed.action === "run_payroll") {
        const existing = await tx.payrollRun.findUnique({
          where: { tenantId_month: { tenantId, month: parsed.month } },
        });
        if (existing) throw new Error("PAYROLL_EXISTS");

        const emps = await tx.employee.findMany({ where: { tenantId, isActive: true } });
        let totalGross = 0;
        let totalNet = 0;
        let bonusAmount = 0;

        const run = await tx.payrollRun.create({
          data: {
            tenantId,
            month: parsed.month,
            status: "APPROVED",
            preparedBy: name,
            approvedBy: name,
          },
        });

        for (const emp of emps) {
          const basic = Number(emp.basicSalary);
          const allow = Number(emp.allowances);
          const deduct = Number(emp.deductions);
          const bonus = Math.round((basic * parsed.festivalBonusPct) / 100);
          const net = basic + allow + bonus - deduct;
          totalGross += basic + allow + bonus;
          bonusAmount += bonus;
          totalNet += net;

          await tx.payslip.create({
            data: {
              tenantId,
              payrollId: run.id,
              employeeId: emp.id,
              basic,
              allowances: allow,
              bonus,
              deductions: deduct,
              netPay: net,
              paidAt: new Date(),
            },
          });
        }

        return tx.payrollRun.update({
          where: { id: run.id },
          data: { totalGross, totalNet, bonusAmount, status: "PAID" },
          include: { payslips: { include: { employee: true } } },
        });
      }

      return null;
    });

    await logAudit({
      tenantId,
      actorId: userId,
      action: `HR_${parsed.action.toUpperCase()}`,
      entityType: "HR",
    });

    return apiOk(result, 201);
  } catch (err) {
    if (err instanceof Error && err.message === "PAYROLL_EXISTS") {
      return apiError("CONFLICT", "এই মাসের পেরোল ইতিমধ্যে তৈরি করা হয়েছে।", 409);
    }
    return handleRouteError(err);
  }
}
