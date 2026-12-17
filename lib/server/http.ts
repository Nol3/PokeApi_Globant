import { NextResponse } from "next/server";

export function jsonResponse(
  data: unknown,
  status = 200,
  headers?: Record<string, string>,
): NextResponse {
  return NextResponse.json(data, { status, headers });
}

export function errorResponse(
  message: string,
  status: number,
  code?: string,
  headers?: Record<string, string>,
): NextResponse {
  return NextResponse.json({ error: message, ...(code ? { code } : {}) }, { status, headers });
}

export async function readJsonBody(request: Request): Promise<{ ok: true; value: unknown } | { ok: false }> {
  try {
    const contentType = request.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) return { ok: false };
    const value = (await request.json()) as unknown;
    return { ok: true, value };
  } catch {
    return { ok: false };
  }
}
