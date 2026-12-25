import type { Metadata } from "next";
import { Prose } from "@/components/shop/prose";
import { store } from "@/lib/config";

export const metadata: Metadata = { title: "Privacy policy" };

export default function Page() {
  return (
    <Prose title="Privacy policy" updated="13 December 2026">
      <p>{store.name} (ABN {store.abn}) respects your privacy. This policy explains what we collect, why, and your choices. We follow the Australian Privacy Principles.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Name, email, phone and delivery address, to process and deliver orders.</li>
        <li>Order history, to provide receipts, returns and support.</li>
        <li>Your email marketing choice, with the date and where you gave it.</li>
        <li>Basic technical data (IP address, browser) to keep the site secure.</li>
      </ul>
      <p>We never see or store your card details. Payments are handled by Stripe.</p>
      <h2>Who we share it with</h2>
      <ul>
        <li>Stripe (payments) – may process data in the United States.</li>
        <li>Australia Post and our partner warehouses (delivery).</li>
        <li>Google (address suggestions at checkout, and Google sign-in if you choose it).</li>
        <li>Our email provider (order and marketing emails) and hosting provider (Microsoft Azure, Australia East).</li>
      </ul>
      <h2>How we protect it</h2>
      <p>Passwords are hashed, the database is encrypted, and your phone number and address are encrypted again at field level. Staff accounts use two-factor sign in and every admin change is logged.</p>
      <h2>Your choices</h2>
      <ul>
        <li>Download a copy of your data or delete your account from Account &gt; Privacy and emails.</li>
        <li>Unsubscribe from marketing using the link in any email; it takes effect within 5 business days.</li>
        <li>Ask us to correct your information, or complain, by emailing {store.email}. If you're not satisfied you can contact the OAIC.</li>
      </ul>
      <h2>How long we keep it</h2>
      <p>Order records are kept for 5 years for tax purposes. If you delete your account, orders are kept without your name or address. Abandoned bags and old logs are deleted automatically.</p>
    </Prose>
  );
}
