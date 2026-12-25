import Link from "next/link";
import { store } from "@/lib/config";
import { NewsletterForm } from "./newsletter";
import { Logo } from "./header";

const cols = [
  { title: "Shop", links: [["Women", "/shop?dept=women"], ["Men", "/shop?dept=men"], ["Kids", "/shop?dept=kids"], ["Ethnic wear", "/shop?group=Ethnic%20wear"], ["Beauty", "/shop?category=beauty"], ["New in", "/shop?new=1"]] },
  { title: "Help", links: [["Delivery", "/shipping"], ["Returns and refunds", "/returns"], ["Size guide", "/size-guide"], ["Track an order", "/account"], ["Contact us", `mailto:${store.email}`]] },
  { title: "About", links: [["Privacy policy", "/privacy"], ["Terms of sale", "/terms"], ["Accessibility", "/accessibility"]] },
];

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-stone text-ink-2">
      <div className="mx-auto grid max-w-[1400px] gap-12 px-4 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-[15px] leading-relaxed">{store.tagline}. Packed and posted from {store.location}.</p>
          <NewsletterForm />
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h2 className="mb-4 font-sans text-[14px] tracking-normal text-ink">{c.title}</h2>
            <ul className="space-y-2.5 text-[15px]">
              {c.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-brand hover-underline">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-2 px-4 py-6 text-[13px] text-muted md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} {store.name}. ABN {store.abn}. Prices in AUD{store.gstRegistered ? ", including GST" : ". GST isn't included: we're not registered for GST yet"}.</p>
          <p>We accept Visa, Mastercard, Amex, Apple Pay, Google Pay and Afterpay.</p>
        </div>
      </div>
    </footer>
  );
}
