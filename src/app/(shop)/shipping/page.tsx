import type { Metadata } from "next";
import { Prose } from "@/components/shop/prose";
import { store } from "@/lib/config";
import { formatCents, formatShort } from "@/lib/money";

export const metadata: Metadata = { title: "Delivery" };

export default function Page() {
  return (
    <Prose title="Delivery" updated="13 December 2026">
      <p>We pack orders in {store.location} on business days and ship Australia-wide with Australia Post. You'll see the exact cost and expected delivery time at checkout before you pay.</p>
      <table>
        <thead><tr><th>Option</th><th>Typical time</th><th>Cost</th></tr></thead>
        <tbody>
          <tr><td>Parcel Post</td><td>2–8 business days</td><td>From {formatCents(995)}, free over {formatShort(store.freeShippingThresholdCents)}</td></tr>
          <tr><td>Express Post</td><td>1–3 business days</td><td>From {formatCents(1495)}</td></tr>
          <tr><td>Parcel Locker</td><td>2–8 business days</td><td>From {formatCents(895)}, free over {formatShort(store.freeShippingThresholdCents)}</td></tr>
        </tbody>
      </table>
      <h2>Tracking</h2>
      <p>When your order ships we email an Australia Post tracking number. You can also see it in your account.</p>
      <h2>Dangerous goods</h2>
      <p>Some beauty products such as perfume, nail polish and aerosols can't travel by air. They're sent by road, which can take longer.</p>
    </Prose>
  );
}
