import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getApiAuth } from "@/lib/auth";
import { runCustomerConcierge } from "@/lib/ai-engine";
import { scanUntrustedInputForInjection } from "@/lib/ai-security";
import { logSecurityEvent } from "@/lib/audit";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { apiError, apiOk, makeRequestId } from "@/lib/api";

const schema = z.object({
  brandSlug: z.string().default("makkah-pharmacy"),
  query: z.string().min(1).max(500),
  lang: z.enum(["en", "hi"]).default("en"),
});

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const rl = checkRateLimit(`concierge:${getClientIp(req.headers)}`, 30, 60_000);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Too many AI concierge requests. Please slow down.", 429, undefined, requestId);
  }
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const parsed = schema.safeParse(rawBody);
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Please type a question.", 400, undefined, requestId);

  const tenant = await prisma.tenant.findUnique({ where: { slug: parsed.data.brandSlug } });
  if (!tenant) return apiError("BRAND_NOT_FOUND", "Store not found.", 404, undefined, requestId);

  const auth = await getApiAuth(req);
  const inj = scanUntrustedInputForInjection(parsed.data.query);
  if (!inj.safe) {
    await logSecurityEvent({
      severity: "HIGH",
      category: "PROMPT_INJECTION",
      message: `Blocked AI prompt-injection attempt (${inj.matchedRules.join(", ")})`,
      tenantId: tenant.id,
      actorId: auth?.userId ?? null,
      requestId,
    });
    return apiError("AI_POLICY_BLOCK", "Input blocked by AI security policy.", 400, undefined, requestId);
  }

  const result = await runCustomerConcierge({
    tenantId: tenant.id,
    query: parsed.data.query,
    lang: parsed.data.lang,
    actorId: auth?.userId ?? null,
  });

  return apiOk(result, 200, requestId);
}
