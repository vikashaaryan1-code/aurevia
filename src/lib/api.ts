import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

export function makeRequestId(): string {
  return `req_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

export function apiOk<T>(data: T, status = 200, requestId?: string) {
  return NextResponse.json(
    {
      ok: true,
      data,
      request_id: requestId ?? makeRequestId(),
    },
    { status }
  );
}

export function apiError(
  code: string,
  message: string,
  status = 400,
  fieldErrors?: Record<string, string>,
  requestId?: string
) {
  return NextResponse.json(
    {
      ok: false,
      code,
      message,
      request_id: requestId ?? makeRequestId(),
      ...(fieldErrors ? { field_errors: fieldErrors } : {}),
    },
    { status }
  );
}

export function zodFieldErrors(issues: Array<{ path: (string | number)[]; message: string }>) {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.join(".") || "form";
    out[key] = issue.message;
  }
  return out;
}
