import type { OrderStatus } from "@/lib/types";

const MAP: Record<OrderStatus, [string, string]> = {
  PendingPayment: ["Awaiting payment", "bg-stone-2 text-ink-2"],
  Paid: ["Awaiting approval", "bg-marigold-soft text-warn"],
  Packing: ["Approved, packing", "bg-brand-soft text-brand"],
  Shipped: ["Shipped", "bg-[#e6eefb] text-[#234a8a]"],
  Delivered: ["Delivered", "bg-ok-soft text-ok"],
  Cancelled: ["Cancelled", "bg-stone-2 text-muted"],
  ReturnRequested: ["Return requested", "bg-brand-soft text-brand"],
  Refunded: ["Refunded", "bg-stone-2 text-ink-2"],
  PartiallyRefunded: ["Part refunded", "bg-stone-2 text-ink-2"],
};

export const statusLabel = (s: OrderStatus) => MAP[s][0];

export function StatusBadge({ status }: { status: OrderStatus }) {
  const [label, cls] = MAP[status];
  return <span className={`inline-flex items-center rounded-[3px] px-2.5 py-0.5 text-[12px] font-semibold ${cls}`}>{label}</span>;
}

export const trackingUrl = (tn: string) => `https://auspost.com.au/mypost/track/details/${encodeURIComponent(tn)}`;
