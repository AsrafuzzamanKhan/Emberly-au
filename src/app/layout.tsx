import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Providers } from "@/components/providers";
import { store } from "@/lib/config";
import "./globals.css";

// Self-hosted (OFL licence, see src/fonts/LICENSE-*) so builds don't depend on Google Fonts and the CSP stays tight.
// Fraunces: warm serif for headlines. Inter: everything you read and tap.
const inter = localFont({ src: "../fonts/inter-latin-wght-normal.woff2", variable: "--font-inter", display: "swap", weight: "100 900" });
const fraunces = localFont({ src: "../fonts/fraunces-latin-opsz-normal.woff2", variable: "--font-fraunces", display: "swap", weight: "100 900" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: `${store.name} | Clothing, ethnic wear and beauty in Australia`, template: `%s | ${store.name}` },
  description: `${store.tagline}. Sarees, panjabi, tees, activewear, beauty and sunglasses with Australia Post delivery and Afterpay.`,
  openGraph: { siteName: store.name, locale: "en_AU", type: "website" },
};

// Every page is rendered per request so the CSP nonce (src/proxy.ts) can be applied to Next.js scripts.
export const dynamic = "force-dynamic";

export const viewport: Viewport = { themeColor: "#0e4d3a", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU" className={`${inter.variable} ${fraunces.variable}`}>
      {/* Browser extensions (e.g. ColorZilla's cz-shortcut-listen) add attributes to <body> before React loads.
          This only ignores attribute differences on <body> itself, not on anything inside it. */}
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
