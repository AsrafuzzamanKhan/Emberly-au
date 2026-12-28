"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCart, useSession } from "@/components/providers";
import { apiFetch, ApiError } from "@/lib/client-api";
import { formatCents, gstOf } from "@/lib/money";
import { store } from "@/lib/config";
import type { ShippingOption } from "@/lib/types";
import { AddressAutocomplete } from "./address-autocomplete";
import { LockIcon } from "@/components/ui/icons";
import { PaymentStep, type PaymentSession } from "./payment-step";

const STATES = ["ACT", "NSW", "NT", "QLD", "SA", "TAS", "VIC", "WA"];

type Errors = Record<string, string | undefined>;

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {error && <p id={`${id}-err`} className="mt-1.5 text-[13px] text-bad">{error}</p>}
    </div>
  );
}

export function CheckoutForm() {
  const cart = useCart();
  const { user } = useSession();
  const [f, setF] = useState({ email: "", phone: "", firstName: "", lastName: "", line1: "", line2: "", suburb: "", state: "", postcode: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [options, setOptions] = useState<ShippingOption[] | null>(null);
  const [shipCode, setShipCode] = useState<string>("");
  const [quoteError, setQuoteError] = useState<string>();
  const [code, setCode] = useState("");
  const [discount, setDiscount] = useState<{ code: string; discountCents: number; freeShipping: boolean } | null>(null);
  const [codeError, setCodeError] = useState<string>();
  const [marketing, setMarketing] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string>();
  const [payment, setPayment] = useState<PaymentSession | null>(null);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const items = useMemo(() => cart.lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })), [cart.lines]);

  useEffect(() => {
    if (user) setF((x) => ({ ...x, email: x.email || user.email, firstName: x.firstName || user.firstName, lastName: x.lastName || user.lastName }));
  }, [user]);

  // re-check prices and stock with the server (prices are never trusted from the browser)
  useEffect(() => {
    if (!cart.ready || !items.length) return;
    apiFetch<{ lines: { variantId: number; priceCents: number; stock: number }[]; problems: string[] }>("/cart/validate", { method: "POST", json: { items } })
      .then((r) => {
        setProblems(r.problems);
        r.lines.forEach((l) => {
          const mine = cart.lines.find((c) => c.variantId === l.variantId);
          if (mine && (mine.priceCents !== l.priceCents || mine.maxQty !== Math.min(10, l.stock))) cart.sync(l.variantId, l.priceCents, l.stock);
        });
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.ready, items.length]);

  // Australia Post quote once we have a postcode
  useEffect(() => {
    if (!/^\d{4}$/.test(f.postcode) || !items.length) { setOptions(null); return; }
    const t = setTimeout(() => {
      apiFetch<ShippingOption[]>("/shipping/quote", { method: "POST", json: { postcode: f.postcode, items } })
        .then((o) => {
          setOptions(o);
          setQuoteError(undefined);
          setShipCode((c) => (o.some((x) => x.code === c) ? c : o[0]?.code ?? ""));
        })
        .catch((e) => setQuoteError(e instanceof ApiError ? e.message : "Couldn't get delivery prices. Check your postcode."));
    }, 300);
    return () => clearTimeout(t);
  }, [f.postcode, items]);

  const subtotal = cart.subtotalCents;
  const ship = options?.find((o) => o.code === shipCode);
  const shipCents = discount?.freeShipping ? 0 : ship?.cents ?? 0;
  const total = subtotal - (discount?.discountCents ?? 0) + shipCents;

  const applyCode = async () => {
    setCodeError(undefined);
    try {
      setDiscount(await apiFetch("/cart/discount", { method: "POST", json: { code, subtotalCents: subtotal } }));
    } catch (e) {
      setDiscount(null);
      setCodeError(e instanceof ApiError ? e.message : "Couldn't check that code.");
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(undefined);
    const err: Errors = {};
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) err.email = "Enter a valid email address.";
    if (!f.firstName.trim()) err.firstName = "Enter your first name.";
    if (!f.lastName.trim()) err.lastName = "Enter your last name.";
    if (!f.line1.trim()) err.line1 = "Enter your street address.";
    if (!f.suburb.trim()) err.suburb = "Enter your suburb.";
    if (!STATES.includes(f.state)) err.state = "Choose a state.";
    if (!/^\d{4}$/.test(f.postcode)) err.postcode = "Enter a 4-digit postcode.";
    if (!shipCode) err.shipping = store.showDeliveryOptions ? "Choose a delivery option." : "We couldn't work out delivery yet. Check your postcode and try again.";
    setErrors(err);
    if (Object.keys(err).length) {
      document.getElementById(Object.keys(err)[0])?.focus();
      return;
    }
    setBusy(true);
    try {
      const r = await apiFetch<PaymentSession>("/checkout/session", {
        method: "POST",
        json: {
          email: f.email, phone: f.phone, firstName: f.firstName, lastName: f.lastName,
          address: { line1: f.line1, line2: f.line2, suburb: f.suburb, state: f.state, postcode: f.postcode, country: "AU" },
          items, shippingCode: shipCode, discountCode: discount?.code, marketingOptIn: marketing,
        },
      });
      // step 2: card details in Stripe's embedded form on this page (card data goes straight to Stripe)
      setPayment(r);
      setBusy(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      if (e instanceof ApiError && e.errors) setErrors(Object.fromEntries(Object.entries(e.errors).map(([k, v]) => [k, v[0]])));
      setFormError(e instanceof ApiError ? e.message : "Couldn't start payment. Try again.");
      setBusy(false);
    }
  };

  if (cart.ready && cart.lines.length === 0 && !payment) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="text-3xl">Your bag is empty</h1>
        <p className="mt-3 text-muted">Add something you love, then come back to check out.</p>
        <Link href="/shop" className="press mt-8 inline-block rounded-[3px] bg-brand px-7 py-3.5 font-semibold text-white">Continue shopping</Link>
      </div>
    );
  }

  const inp = (id: keyof typeof f, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input id={id} value={f[id]} onChange={set(id)} aria-invalid={!!errors[id]} aria-describedby={errors[id] ? `${id}-err` : undefined} className={`field ${errors[id] ? "field-error" : ""}`} {...extra} />
  );

  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[2rem] md:text-[2.4rem]">Checkout</h1>
        <Steps current={payment ? 2 : 1} />
      </div>
      <form onSubmit={submit} noValidate className="mt-6 grid gap-10 lg:grid-cols-[1fr_420px]">
        {payment ? (
          <PaymentStep
            session={payment}
            details={{ ...f, shippingMethod: ship?.name ?? "" }}
            onEdit={() => setPayment(null)}
          />
        ) : (
        <div className="space-y-10">
          <section aria-labelledby="h-contact">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 id="h-contact" className="text-xl">Contact</h2>
              {user && <span className="text-[13px] text-muted">Signed in as {user.email}</span>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field error={errors.email} id="email" label="Email for your receipt">{inp("email", { type: "email", autoComplete: "email" })}</Field>
              <Field error={errors.phone} id="phone" label="Mobile (optional, for delivery updates)">{inp("phone", { type: "tel", autoComplete: "tel" })}</Field>
            </div>
            <p className="mt-3 text-[13px] text-muted">We'll email your order confirmation and every update to this address.</p>
          </section>

          <section aria-labelledby="h-addr">
            <h2 id="h-addr" className="mb-4 text-xl">Delivery address</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field error={errors.firstName} id="firstName" label="First name">{inp("firstName", { autoComplete: "given-name" })}</Field>
              <Field error={errors.lastName} id="lastName" label="Last name">{inp("lastName", { autoComplete: "family-name" })}</Field>
              <div className="sm:col-span-2">
                <label htmlFor="line1" className="label">Street address</label>
                <AddressAutocomplete
                  id="line1"
                  value={f.line1}
                  error={errors.line1}
                  onChange={(v) => setF((x) => ({ ...x, line1: v }))}
                  onPick={(a) => setF((x) => ({ ...x, ...a, line2: x.line2 }))}
                />
              </div>
              <div className="sm:col-span-2">
                <Field error={errors.line2} id="line2" label="Apartment, unit or company (optional)">{inp("line2", { autoComplete: "address-line2" })}</Field>
              </div>
              <Field error={errors.suburb} id="suburb" label="Suburb">{inp("suburb", { autoComplete: "address-level2" })}</Field>
              <div className="grid grid-cols-2 gap-4">
                <Field error={errors.state} id="state" label="State">
                  <select id="state" value={f.state} onChange={set("state")} className={`field ${errors.state ? "field-error" : ""}`} autoComplete="address-level1">
                    <option value="">Select</option>
                    {STATES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </Field>
                <Field error={errors.postcode} id="postcode" label="Postcode">{inp("postcode", { inputMode: "numeric", maxLength: 4, autoComplete: "postal-code" })}</Field>
              </div>
            </div>
          </section>

          {store.showDeliveryOptions && <section aria-labelledby="h-ship">
            <h2 id="h-ship" className="mb-4 text-xl">Delivery method</h2>
            {!options && !quoteError && <p className="rounded-[4px] bg-stone p-4 text-[14px] text-muted">Enter your postcode to see Australia Post prices and delivery times.</p>}
            {quoteError && <p className="rounded-[4px] bg-bad-soft p-4 text-[14px] text-bad">{quoteError}</p>}
            {options && (
              <div role="radiogroup" aria-label="Delivery method" className="space-y-3">
                {options.map((o) => (
                  <label key={o.code} data-selected={shipCode === o.code} className={`flex cursor-pointer items-start gap-3 rounded-[4px] border p-4 transition-colors ${shipCode === o.code ? "border-ink bg-stone/50" : "border-line hover:border-ink/40"}`}>
                    <input type="radio" name="ship" value={o.code} checked={shipCode === o.code} onChange={() => setShipCode(o.code)} className="mt-1 h-4 w-4 accent-brand" />
                    <span className="flex-1">
                      <span className="flex justify-between gap-3 text-[15px] font-semibold">
                        <span>{o.name}</span>
                        <span className="tabular-nums">{o.cents === 0 || discount?.freeShipping ? "Free" : formatCents(o.cents)}</span>
                      </span>
                      <span className="mt-0.5 block text-[14px] text-ink-2">{o.eta}</span>
                      <span className="block text-[13px] text-muted">{o.description}</span>
                    </span>
                  </label>
                ))}
              </div>
            )}
            {errors.shipping && <p className="mt-2 text-[13px] text-bad">{errors.shipping}</p>}
          </section>}

          <section>
            <label className="flex items-start gap-3 text-[14px] leading-snug">
              <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-0.5 h-4 w-4 accent-brand" />
              <span>Email me about new arrivals and offers. You can unsubscribe at any time.</span>
            </label>
            <p className="mt-4 text-[13px] leading-relaxed text-muted">
              We collect your name, contact and address to deliver your order and send updates. Payments are processed by Stripe; we never see or store your card. See our <Link href="/privacy" className="underline">privacy policy</Link> and <Link href="/terms" className="underline">terms of sale</Link>.
            </p>
          </section>
        </div>
        )}

        <aside className="lg:sticky lg:top-36 lg:self-start">
          <div className="rounded-[4px] border border-line bg-stone/40 p-5">
            <h2 className="mb-4 text-lg">Order summary</h2>
            {problems.length > 0 && (
              <div role="alert" className="mb-4 rounded-[3px] bg-warn-soft p-3 text-[13px] text-warn">{problems.map((p) => <p key={p}>{p}</p>)}</div>
            )}
            <ul className="max-h-[320px] space-y-4 overflow-y-auto pr-1">
              {cart.lines.map((l) => (
                <li key={l.variantId} className="flex gap-3">
                  <span className="relative h-20 w-15 shrink-0 overflow-hidden rounded-[3px] bg-stone">
                    <Image src={l.image} alt="" fill sizes="60px" className="object-cover" />
                    <span className="absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] font-semibold text-white">{l.quantity}</span>
                  </span>
                  <span className="flex-1 text-[14px]">
                    <span className="block font-medium leading-snug">{l.name}</span>
                    <span className="block text-muted">{l.colour} / {l.size}</span>
                  </span>
                  <span className="text-[14px] font-medium tabular-nums">{formatCents(l.priceCents * l.quantity)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 border-t border-line pt-4">
              <label htmlFor="code" className="label">Discount code</label>
              <div className="flex gap-2">
                <input id="code" value={code} disabled={!!payment} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. WELCOME10" className="field h-11 disabled:opacity-60" />
                <button type="button" onClick={applyCode} disabled={!code || !!payment} className="press h-11 rounded-[4px] border border-ink px-4 text-[14px] font-semibold disabled:opacity-40">Apply</button>
              </div>
              {codeError && <p className="mt-1.5 text-[13px] text-bad">{codeError}</p>}
              {discount && <p className="mt-1.5 text-[13px] text-ok">Code {discount.code} applied.</p>}
            </div>

            <dl className="mt-5 space-y-2 border-t border-line pt-4 text-[15px]">
              <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{formatCents(subtotal)}</dd></div>
              {discount && discount.discountCents > 0 && <div className="flex justify-between text-ok"><dt>Discount ({discount.code})</dt><dd className="tabular-nums">−{formatCents(discount.discountCents)}</dd></div>}
              <div className="flex justify-between"><dt>Delivery{!store.showDeliveryOptions && ship ? ` (${ship.name})` : ""}</dt><dd className="tabular-nums">{ship ? (shipCents === 0 ? "Free" : formatCents(shipCents)) : "Enter postcode"}</dd></div>
              <div className="flex justify-between border-t border-line pt-3 text-[18px] font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatCents(total)}</dd></div>
              <p className="text-[13px] text-muted">{store.gstRegistered ? `Includes ${formatCents(gstOf(total))} GST` : "GST not included (seller not registered for GST)"}. AUD.</p>
            </dl>

            {!store.showDeliveryOptions && (quoteError || errors.shipping) && <p role="alert" className="mt-4 rounded-[3px] bg-bad-soft p-3 text-[14px] text-bad">{quoteError ?? errors.shipping}</p>}
            {formError && <p role="alert" className="mt-4 rounded-[3px] bg-bad-soft p-3 text-[14px] text-bad">{formError}</p>}
            {!payment && (
              <>
                <button disabled={busy || !cart.ready} className="press mt-5 flex h-13 w-full items-center justify-center gap-2 rounded-[3px] bg-brand text-[16px] font-semibold text-white hover:bg-brand-deep disabled:opacity-60">
                  <LockIcon size={18} /> {busy ? "Preparing secure payment…" : "Continue to payment"}
                </button>
                <p className="mt-3 text-center text-[12px] text-muted">Enter your card on the next step. Card, Apple Pay, Google Pay and Afterpay.</p>
              </>
            )}
            {payment && <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[12px] text-muted"><LockIcon size={13} /> Total locked at {formatCents(payment.totalCents)}. Payments by Stripe.</p>}
          </div>
        </aside>
      </form>
    </div>
  );
}

const STEPS = ["Bag", "Details", "Payment", "Confirmed"];

function Steps({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-2 text-[13px]" aria-label="Checkout progress">
      {STEPS.map((label, i) => {
        const done = i < current;
        const here = i === current;
        return (
          <li key={label} className="flex items-center gap-2" aria-current={here ? "step" : undefined}>
            <span className={`grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold ${done ? "bg-ok text-white" : here ? "bg-ink text-white" : "bg-stone-2 text-muted"}`}>
              {done ? "✓" : i + 1}
            </span>
            <span className={`hidden sm:inline ${here ? "font-semibold text-ink" : "text-muted"}`}>{label}</span>
            {i < STEPS.length - 1 && <span aria-hidden className={`h-px w-5 sm:w-8 ${done ? "bg-ok" : "bg-line"}`} />}
          </li>
        );
      })}
    </ol>
  );
}
