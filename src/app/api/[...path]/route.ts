/**
 * Single entry point for every browser call to /api/*: proxied to the ASP.NET Core API so the
 * browser only ever talks to this site. Cookies, status codes and Set-Cookie headers pass straight through.
 */
import { apiUrl } from "@/lib/config";

const HOP_BY_HOP = new Set(["connection", "keep-alive", "transfer-encoding", "upgrade", "host", "content-length"]);

async function handle(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const incoming = new URL(req.url);
  const target = new URL(`/api/${path.map(encodeURIComponent).join("/")}${incoming.search}`, apiUrl());
  const headers = new Headers();
  req.headers.forEach((v, k) => {
    if (!HOP_BY_HOP.has(k.toLowerCase())) headers.set(k, v);
  });
  // keep what the hosting ingress already set (it knows the real scheme/host); fill in only if missing
  if (!headers.has("x-forwarded-host")) headers.set("x-forwarded-host", req.headers.get("host") ?? incoming.host);
  if (!headers.has("x-forwarded-proto")) headers.set("x-forwarded-proto", incoming.protocol.replace(":", ""));

  const res = await fetch(target, {
    method: req.method,
    headers,
    body: ["GET", "HEAD"].includes(req.method) ? undefined : await req.arrayBuffer(),
    redirect: "manual",
    cache: "no-store",
  });
  const out = new Headers();
  res.headers.forEach((v, k) => {
    if (!HOP_BY_HOP.has(k.toLowerCase()) && k.toLowerCase() !== "set-cookie" && k.toLowerCase() !== "content-encoding") out.set(k, v);
  });
  for (const c of res.headers.getSetCookie()) out.append("set-cookie", c);
  return new Response(res.body, { status: res.status, headers: out });
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
