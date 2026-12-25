"use client";

import { useMemo } from "react";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { LockIcon } from "@/components/ui/icons";

/** What POST /api/checkout/session returns: a Stripe embedded-checkout client secret for the new order. */
export interface PaymentSession {
  orderNumber: string;
  totalCents: number;
  clientSecret: string;
  publishableKey: string;
}

interface Details {
  email: string;
  firstName: string;
  lastName: string;
  line1: string;
  line2: string;
  suburb: string;
  state: string;
  postcode: string;
  shippingMethod: string;
}

// one Stripe.js instance per publishable key
const stripeCache = new Map<string, Promise<Stripe | null>>();
const stripeFor = (key: string) => {
  if (!stripeCache.has(key)) stripeCache.set(key, loadStripe(key));
  return stripeCache.get(key)!;
};

export function PaymentStep({ session, details, onEdit }: { session: PaymentSession; details: Details; onEdit: () => void }) {
  return (
    <div className="space-y-6">
      <section aria-labelledby="h-review" className="rounded-[4px] border border-line p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="grid flex-1 gap-4 text-[14px] sm:grid-cols-2">
            <div>
              <h2 id="h-review" className="mb-1 text-[13px] text-muted">Contact</h2>
              <p className="font-medium">{details.firstName} {details.lastName}</p>
              <p className="text-ink-2">{details.email}</p>
            </div>
            <div>
              <p className="mb-1 text-[13px] text-muted">Deliver to</p>
              <p className="text-ink-2">
                {details.line1}{details.line2 ? `, ${details.line2}` : ""}<br />
                {details.suburb} {details.state} {details.postcode}
              </p>
              {details.shippingMethod && <p className="mt-1 text-[13px] text-muted">{details.shippingMethod}</p>}
            </div>
          </div>
          <button type="button" onClick={onEdit} className="shrink-0 text-[14px] font-medium underline underline-offset-4 hover:text-brand">Edit</button>
        </div>
      </section>

      <section aria-labelledby="h-pay">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="h-pay" className="text-xl">Payment</h2>
          <span className="flex items-center gap-1.5 text-[13px] text-muted"><LockIcon size={14} /> Encrypted by Stripe</span>
        </div>
        <div className="overflow-hidden rounded-[4px] border border-line bg-white p-1 sm:p-3">
          <StripeEmbedded clientSecret={session.clientSecret} publishableKey={session.publishableKey} />
        </div>
        <p className="mt-3 text-[13px] text-muted">
          Order <strong className="text-ink">{session.orderNumber}</strong>. Items are held for you for 30 minutes while you pay.
          Once payment is confirmed we&apos;ll email your confirmation. Every order is checked by our team before it ships.
        </p>
      </section>
    </div>
  );
}

/** Stripe's embedded checkout: card form + confirm button inside Stripe's frame. Stripe returns to /checkout/success. */
function StripeEmbedded({ clientSecret, publishableKey }: { clientSecret: string; publishableKey: string }) {
  const stripe = useMemo(() => stripeFor(publishableKey), [publishableKey]);
  const options = useMemo(() => ({ clientSecret }), [clientSecret]);
  return (
    <EmbeddedCheckoutProvider stripe={stripe} options={options}>
      <EmbeddedCheckout className="min-h-[420px]" />
    </EmbeddedCheckoutProvider>
  );
}
