import { NextResponse } from "next/server";
import type { z } from "zod";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown
  ) {
    super(message);
  }
}

export function ok<T>(data: T, status = 200, headers?: Record<string, string>) {
  return NextResponse.json({ ok: true, data }, { status, headers });
}

export function fail(message: string, status = 400, details?: unknown) {
  return NextResponse.json({ ok: false, error: message, details }, { status });
}

export type Parsed<T> = { data: T; error?: never } | { error: NextResponse; data?: never };

export const MAX_JSON_BODY_BYTES = 256 * 1024;

/** Reads JSON with a hard byte limit, including requests that omit Content-Length. */
export async function readJsonBody(req: Request, options: { allowEmpty?: boolean } = {}): Promise<Parsed<unknown>> {
  const lengthHeader = req.headers.get("content-length");
  const declaredLength = lengthHeader === null ? NaN : Number(lengthHeader);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_JSON_BODY_BYTES) {
    return { error: fail("Request body is too large.", 413) };
  }

  const reader = req.body?.getReader();
  if (!reader) {
    return options.allowEmpty ? { data: {} } : { error: fail("Invalid JSON body.", 400) };
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_JSON_BODY_BYTES) {
        await reader.cancel().catch(() => undefined);
        return { error: fail("Request body is too large.", 413) };
      }
      chunks.push(value);
    }
  } catch {
    return { error: fail("Invalid JSON body.", 400) };
  } finally {
    reader.releaseLock();
  }

  if (totalBytes === 0 && options.allowEmpty) return { data: {} };
  try {
    const bytes = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return { data: JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) };
  } catch {
    return { error: fail("Invalid JSON body.", 400) };
  }
}

/** Validates a JSON request body. Returns the parsed data or a ready 422 response. */
export async function parseJson<TSchema extends z.ZodTypeAny>(req: Request, schema: TSchema): Promise<Parsed<z.infer<TSchema>>> {
  const body = await readJsonBody(req);
  if (body.error) return body;
  const result = schema.safeParse(body.data);
  if (!result.success) {
    const issues = result.error.issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    }));
    return { error: fail(issues[0]?.message ?? "Validation failed.", 422, issues) };
  }
  return { data: result.data };
}

/** Validates URL search params. */
export function parseParams<TSchema extends z.ZodTypeAny>(params: URLSearchParams, schema: TSchema): Parsed<z.infer<TSchema>> {
  const raw = Object.fromEntries(params.entries());
  const result = schema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
    return { error: fail(issues[0]?.message ?? "Invalid query parameters.", 422, issues) };
  }
  return { data: result.data };
}

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

/**
 * CSRF defence for cookie-authenticated mutations: browsers always send `Origin` on cross-origin
 * POST/PUT/PATCH/DELETE requests, so a mismatch means the request did not come from our own pages.
 */
export function isSameOrigin(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") return false;
  const origin = req.headers.get("origin");
  if (!origin) return true; // Same-origin GET-like requests and older clients may omit it
  try {
    const originHost = new URL(origin).host;
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (originHost === host) return true; const appHost = new URL(APP_URL.startsWith("http") ? APP_URL : "https://" + APP_URL).host;
    return originHost === host || originHost === appHost;
  } catch {
    return false;
  }
}

export function rejectCrossSite(req: Request): NextResponse | null {
  return isSameOrigin(req) ? null : fail("Cross-site request blocked.", 403);
}

export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

export function userAgent(req: Request): string | null {
  return req.headers.get("user-agent");
}
