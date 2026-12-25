import type { Metadata } from "next";
import { Prose } from "@/components/shop/prose";
import { store } from "@/lib/config";

export const metadata: Metadata = { title: "Terms of sale" };

export default function Page() {
  return (
    <Prose title="Terms of sale" updated="13 December 2026">
      <p>These terms apply when you buy from {store.name}. Nothing in them limits your rights under the Australian Consumer Law.</p>
      <h2>Prices</h2>
      <p>All prices are in Australian dollars. {store.gstRegistered ? "Prices include GST." : "We are not currently registered for GST, so no GST is charged."} Delivery costs are shown at checkout before you pay. Any “was” price is the price the item genuinely sold at before the sale.</p>
      <h2>Orders</h2>
      <p>Your order is confirmed once payment is approved by Stripe. If an item turns out to be unavailable we'll tell you and refund it in full.</p>
      <h2>Returns</h2>
      <p>See our returns and refunds page.</p>
      <h2>Contact</h2>
      <p>{store.email}, {store.location}.</p>
    </Prose>
  );
}
