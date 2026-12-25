import type { Metadata } from "next";
import { Prose } from "@/components/shop/prose";
import { store } from "@/lib/config";

export const metadata: Metadata = { title: "Returns and refunds" };

export default function Page() {
  return (
    <Prose title="Returns and refunds" updated="13 December 2026">
      <h2>Faulty, damaged or wrong items</h2>
      <p>Under the Australian Consumer Law you're entitled to a repair, replacement or refund if an item has a major problem. This applies to every product we sell, including sale and hygiene items. We cover the cost of return postage. Request a return from your account or email {store.email}.</p>
      <h2>Change of mind</h2>
      <p>We accept change-of-mind returns within {store.changeOfMindReturnDays} days of delivery for unworn items with their tags attached. You pay the return postage. Refunds go back to your original payment method within 5 business days of the item reaching us.</p>
      <h2>Hygiene items</h2>
      <p>For health reasons, underwear, socks and opened cosmetics can't be returned for change of mind. They're marked as hygiene items on the product page and in your bag. This doesn't affect your rights if an item is faulty.</p>
      <h2>Items shipped by our partners</h2>
      <p>Some items are sent directly from Australian partner warehouses. Your return still comes to us and your rights are the same: we're the seller.</p>
      <h2>How to return</h2>
      <ul>
        <li>Sign in, open the order and choose Return items.</li>
        <li>We'll email a return label or the return address within 1 business day.</li>
        <li>Pack the items securely and keep your Australia Post receipt.</li>
      </ul>
    </Prose>
  );
}
