"use client";

export class ApiError extends Error {
  constructor(public status: number, message: string, public errors?: Record<string, string[]>) {
    super(message);
  }
}

/** Browser-side fetch helper for /api/*. Always same-origin with cookies. */
export async function apiFetch<T = unknown>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    credentials: "same-origin",
    headers: { ...(init?.json !== undefined ? { "content-type": "application/json" } : {}), ...init?.headers },
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  });
  if (!res.ok) {
    let msg = "Something went wrong. Try again.";
    let errors: Record<string, string[]> | undefined;
    try {
      const p = await res.json();
      msg = p.title || p.detail || msg;
      errors = p.errors;
    } catch {}
    throw new ApiError(res.status, msg, errors);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
