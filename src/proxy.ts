import { NextResponse, type NextRequest } from "next/server";

/**
 * Runs before every page request:
 *  1. Per-request nonce + Content Security Policy (plan 8.2 "browser protections").
 *  2. Optimistic sign-in check for private pages: no session cookie -> straight to the right sign-in page.
 *     This only saves a round trip. The real check is always the API: every cart, checkout, account and
 *     admin endpoint needs a valid session (and admin ones a staff role + 2FA), whatever this file does.
 */
const SESSION_COOKIES = ["store_auth"];
/** Customer-only pages. Browsing the catalogue stays public; the bag, checkout and account need sign-in. */
const CUSTOMER_PRIVATE = ["/cart", "/checkout", "/account", "/wishlist"];

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = SESSION_COOKIES.some((c) => request.cookies.has(c));

  const adminPage = under(pathname, "/admin") && !under(pathname, "/admin/login");
  const customerPage = CUSTOMER_PRIVATE.some((b) => under(pathname, b));
  if ((adminPage || customerPage) && !hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = adminPage ? "/admin/login" : "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV === "development";
  // Stripe's embedded checkout: script from js.stripe.com, card form in Stripe-hosted frames (card data never touches this site)
  const csp = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://js.stripe.com https://maps.googleapis.com${dev ? " 'unsafe-eval'" : ""}`,
    // style attributes (colour swatches, progress bars) need 'unsafe-inline' for styles only
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob: https://images.unsplash.com https://res.cloudinary.com https://maps.gstatic.com https://maps.googleapis.com https://*.stripe.com`,
    `font-src 'self'`,
    `connect-src 'self' https://maps.googleapis.com https://places.googleapis.com https://api.cloudinary.com https://api.stripe.com https://checkout.stripe.com`,
    `frame-src https://js.stripe.com https://checkout.stripe.com https://hooks.stripe.com`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self' https://checkout.stripe.com`,
    `frame-ancestors 'none'`,
    dev ? "" : "upgrade-insecure-requests",
  ]
    .filter(Boolean)
    .join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|hubs|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
