import { NextResponse } from "next/server";
import type { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { getSession, hasPermission, type SessionPayload } from "./auth";
import { generateRequestId } from "./utils";

export function apiOk<T>(data: T, status = 200, requestId = generateRequestId()) {
  return NextResponse.json(
    { data, meta: { requestId } },
    { status }
  );
}

export function apiError(
  code: string,
  message: string,
  status = 400,
  fields?: Record<string, string>,
  requestId = generateRequestId()
) {
  return NextResponse.json(
    {
      error: { code, message, ...(fields ? { fields } : {}) },
      meta: { requestId },
    },
    { status }
  );
}

export function formatZodError(err: ZodError) {
  const fields: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "body";
    fields[key] = issue.message;
  }
  return apiError("VALIDATION_ERROR", "One or more fields are invalid", 400, fields);
}

export function handleRouteError(err: unknown) {
  if (err && typeof err === "object" && "issues" in err && Array.isArray((err as ZodError).issues)) {
    return formatZodError(err as ZodError);
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return apiError("CONFLICT", "A record with this unique value already exists.", 409);
    }
    if (err.code === "P2025") {
      return apiError("NOT_FOUND", "Requested record was not found.", 404);
    }
  }
  console.error("[EduNexa API Error]", err);
  return apiError("INTERNAL_ERROR", "An unexpected server error occurred.", 500);
}

export async function requireApiAuth(
  permission?: string
): Promise<{ session: SessionPayload; error?: never } | { session?: never; error: NextResponse }> {
  const session = await getSession();
  if (!session) {
    return { error: apiError("UNAUTHORIZED", "Please sign in to continue.", 401) };
  }
  if (permission && !hasPermission(session.role, permission, session.isPlatformAdmin)) {
    return {
      error: apiError(
        "FORBIDDEN",
        "You do not have permission to perform this action.",
        403
      ),
    };
  }
  return { session };
}

export async function logAudit(params: {
  tenantId?: string | null;
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
  requestId?: string;
}) {
  try {
    await prisma.auditEvent.create({
      data: {
        tenantId: params.tenantId ?? null,
        actorId: params.actorId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        details: (params.details ?? {}) as Prisma.InputJsonValue,
        requestId: params.requestId ?? generateRequestId(),
      },
    });
  } catch (e) {
    console.error("[AuditLog Failed]", e);
  }
}
