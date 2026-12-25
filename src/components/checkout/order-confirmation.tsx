"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "@/components/providers";
import { apiFetch } from "@/lib/client-api";
import { formatCents } from "@/lib/money";
import type { Order } from "@/lib/types";

/**
 * Landing here does NOT mark the order paid by itself: the API only does that once Stripe confirms the payment
 * (webhook, or by asking Stripe when this page loads). We poll briefly while that happens.
 */
export function OrderConfirmation() {
  const sp = useSearchParams();
  const orderNo = sp.get("order");
  const { clear } = useCart();
  const [order, setOrder] = useState<Order | null>(null);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    clear();
    window.scrollTo(0, 0); // arriving from the payment step (or Stripe) mid-page
  }, [clear]);

  useEffect(() => {
    if (!orderNo) return;
    let stop = false;
    const load = async () => {
      try {
        const o = await apiFetch<Order>(`/checkout/result?order=${encodeURIComponent(orderNo)}`);
        if (!stop) setOrder(o);
        if (o.status === "PendingPayment" && tries < 10 && !stop) setTimeout(() => setTries((t) => t + 1), 1500);
      } catch {}
    };
    load();
    return () => { stop = true; };
  }, [orderNo, tries]);

  const paid = order && order.status !== "PendingPayment";
  const stillWaiting = order?.status === "PendingPayment" && tries >= 10;

  return (
    <div className="mx-auto max-w-2xl px-4 py-14">
      <div className="text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-ok-soft text-ok">
          <svg width="30" height="30" viewBox="0 0 20 20" aria-hidden><path fill="currentColor" d="M8.3 13.6 4.7 10l-1.4 1.4 5 5 9-9-1.4-1.4z" /></svg>
        </span>
        <h1 className="mt-5 text-[2.2rem] leading-tight">{paid ? "Thank you, your order is in" : stillWaiting ? "We're still confirming your payment" : "Confirming your payment…"}</h1>
        {orderNo && <p className="mt-2 text-muted">Order number <strong className="text-ink">{orderNo}</strong></p>}
        <p className="mt-3 text-ink-2">
          {paid
            ? `We've emailed your confirmation to ${order!.email}.`
            : stillWaiting
              ? "This can take a minute. You'll get an email as soon as Stripe confirms it, and the order will appear in your account."
              : "This only takes a moment. Please keep this page open."}
        </p>
      </div>

      {paid && (
        <ol className="mx-auto mt-10 grid max-w-xl gap-3 sm:grid-cols-3" aria-label="What happens next">
          {[
            ["Payment confirmed", "Stripe has taken your payment securely.", true],
            ["We check and approve", "Our team checks stock and emails you once it's approved.", order!.status !== "Paid"],
            ["On its way", "You'll get an Australia Post tracking link when it ships.", ["Shipped", "Delivered"].includes(order!.status)],
          ].map(([t, d, done], i) => (
            <li key={String(t)} className={`rounded-[4px] border p-4 ${done ? "border-ok/30 bg-ok-soft/50" : "border-line"}`}>
              <span className={`grid h-7 w-7 place-items-center rounded-full text-[12px] font-bold ${done ? "bg-ok text-white" : "bg-stone-2 text-muted"}`}>{done ? "✓" : i + 1}</span>
              <p className="mt-2.5 text-[14px] font-semibold">{t}</p>
              <p className="mt-0.5 text-[13px] text-muted">{d}</p>
            </li>
          ))}
        </ol>
      )}

      {order && (
        <div className="mt-10 rounded-[4px] border border-line p-6">
          <ul className="divide-y divide-line">
            {order.lines.map((l) => (
              <li key={l.variantId} className="flex gap-4 py-3">
                <span className="relative h-20 w-15 shrink-0 overflow-hidden rounded-[3px] bg-stone"><Image src={l.image} alt="" fill sizes="60px" className="object-cover" /></span>
                <span className="flex-1 text-[14px]"><span className="block font-medium">{l.productName}</span><span className="text-muted">{l.colour} / {l.size} × {l.quantity}</span></span>
                <span className="text-[14px] font-medium">{formatCents(l.unitPriceCents * l.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1.5 border-t border-line pt-4 text-[15px]">
            <div className="flex justify-between"><dt>Delivery ({order.shippingMethod})</dt><dd>{order.shippingCents ? formatCents(order.shippingCents) : "Free"}</dd></div>
            {order.discountCents > 0 && <div className="flex justify-between text-ok"><dt>Discount</dt><dd>−{formatCents(order.discountCents)}</dd></div>}
            <div className="flex justify-between text-lg font-semibold"><dt>Total paid</dt><dd>{formatCents(order.totalCents)}</dd></div>
          </dl>
          <p className="mt-4 text-[14px] text-muted">
            Delivering to {order.shippingAddress.line1}, {order.shippingAddress.suburb} {order.shippingAddress.state} {order.shippingAddress.postcode}
          </p>
        </div>
      )}

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link href="/shop" className="press rounded-[3px] bg-brand px-7 py-3.5 font-semibold text-white">Continue shopping</Link>
        <Link href="/account" className="press rounded-[3px] border border-ink/20 px-7 py-3.5 font-semibold">Track your orders</Link>
      </div>
    </div>
  );
}
