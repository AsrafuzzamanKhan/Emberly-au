import type { Metadata } from "next";
import { Prose } from "@/components/shop/prose";
import { store } from "@/lib/config";

export const metadata: Metadata = { title: "Accessibility" };

export default function Page() {
  return (
    <Prose title="Accessibility">
      <p>We aim to meet WCAG 2.2 level AA. The site works with a keyboard and screen readers, respects reduced-motion settings and keeps text contrast high.</p>
      <p>If something doesn't work for you, email {store.email} and we'll help you complete your order another way.</p>
    </Prose>
  );
}
