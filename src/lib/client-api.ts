import type { FieldValues, UseFormSetError } from "react-hook-form";



export class ApiClientError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown
  ) {
    super(message);
  }
}

type Options = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  signal?: AbortSignal;
};

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const { method = "GET", body, query, signal } = options;
  let url = path;
  if (query) {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
    }
    const qs = sp.toString();
    if (qs) url += `?${qs}`;
  }
  const res = await fetch(url, {
    method,
    signal,
    credentials: "same-origin",
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let payload: { ok?: boolean; data?: T; error?: string; details?: unknown } | null;
  try {
    payload = (await res.json()) as { ok?: boolean; data?: T; error?: string; details?: unknown };
  } catch {
    payload = null;
  }
  if (!res.ok || !payload?.ok) {
    throw new ApiClientError(res.status, payload?.error ?? `Request failed (${res.status})`, payload?.details);
  }
  return payload.data as T;
}

export const apiGet = <T>(path: string, query?: Options["query"]) => api<T>(path, { query });
export const apiPost = <T>(path: string, body?: unknown) => api<T>(path, { method: "POST", body });
export const apiPut = <T>(path: string, body?: unknown) => api<T>(path, { method: "PUT", body });
export const apiPatch = <T>(path: string, body?: unknown) => api<T>(path, { method: "PATCH", body });
export const apiDelete = <T>(path: string) => api<T>(path, { method: "DELETE" });

/** Turns API validation details (`[{field, message}]`) into React Hook Form errors. */
export function applyFieldErrors<TFieldValues extends FieldValues>(
  details: unknown,
  setError: UseFormSetError<TFieldValues>
): number {
  if (!Array.isArray(details)) return 0;
  let applied = 0;
  for (const d of details) {
    if (d && typeof d === "object" && "field" in d && "message" in d) {
      setError(String(d.field) as Parameters<UseFormSetError<TFieldValues>>[0], { message: String(d.message) });
      applied++;
    }
  }
  return applied;
}





