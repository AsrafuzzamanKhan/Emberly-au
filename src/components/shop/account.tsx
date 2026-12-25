"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession, useToast } from "@/components/providers";
import { apiFetch, ApiError } from "@/lib/client-api";
import { formatCents } from "@/lib/money";
import type { Address, Order } from "@/lib/types";
import { StatusBadge, trackingUrl } from "./status";

const dateFmt = new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", year: "numeric" });

function useRequireUser() {
  const { user, loading } = useSession();
  const router = useRouter();
  useEffect(() => {
    if (!loading && !user) router.replace("/login?next=/account");
  }, [loading, user, router]);
  return { user, loading };
}

function OrdersList() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  useEffect(() => {
    apiFetch<Order[]>("/orders").then(setOrders).catch(() => setOrders([]));
  }, []);
  if (!orders) return <p className="text-muted">Loading your orders…</p>;
  if (!orders.length)
    return (
      <div className="rounded-[4px] bg-stone p-8 text-center">
        <p className="font-semibold">No orders yet</p>
        <Link href="/shop" className="mt-4 inline-block text-brand underline underline-offset-4">Start shopping</Link>
      </div>
    );
  return (
    <ul className="space-y-3">
      {orders.map((o) => (
        <li key={o.orderNumber}>
          <Link href={`/account/orders/${o.orderNumber}`} className="flex items-center gap-4 rounded-[4px] border border-line p-4 hover:border-ink">
            <div className="flex -space-x-4">
              {o.lines.slice(0, 3).map((l) => (
                <span key={l.variantId} className="relative h-16 w-12 overflow-hidden rounded-[3px] border-2 border-white bg-stone">
                  <Image src={l.image} alt="" fill sizes="48px" className="object-cover" />
                </span>
              ))}
            </div>
            <div className="flex-1">
              <p className="font-semibold">{o.orderNumber}</p>
              <p className="text-[14px] text-muted">Placed {dateFmt.format(new Date(o.placedAt))}, {((n) => `${n} ${n === 1 ? "item" : "items"}`)(o.lines.reduce((a, l) => a + l.quantity, 0))}</p>
            </div>
            <div className="text-right">
              <StatusBadge status={o.status} />
              <p className="mt-1 text-[14px] font-semibold">{formatCents(o.totalCents)}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Details() {
  const { show } = useToast();
  const [p, setP] = useState<{ firstName: string; lastName: string; phone: string; address: Address | null } | null>(null);
  useEffect(() => {
    apiFetch<typeof p>("/account/profile").then(setP).catch(() => {});
  }, []);
  if (!p) return <p className="text-muted">Loading…</p>;
  const a = p.address ?? { line1: "", line2: "", suburb: "", state: "", postcode: "", country: "AU" };
  const setA = (k: keyof Address, v: string) => setP({ ...p, address: { ...a, [k]: v } });
  return (
    <form
      className="grid max-w-2xl gap-4 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        await apiFetch("/account/profile", { method: "PUT", json: p });
        show("Details saved");
      }}
    >
      <div><label className="label" htmlFor="a-fn">First name</label><input id="a-fn" className="field" value={p.firstName} onChange={(e) => setP({ ...p, firstName: e.target.value })} /></div>
      <div><label className="label" htmlFor="a-ln">Last name</label><input id="a-ln" className="field" value={p.lastName} onChange={(e) => setP({ ...p, lastName: e.target.value })} /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="a-ph">Mobile</label><input id="a-ph" className="field" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} /></div>
      <h3 className="pt-2 text-lg sm:col-span-2">Saved delivery address</h3>
      <div className="sm:col-span-2"><label className="label" htmlFor="a-l1">Street address</label><input id="a-l1" className="field" value={a.line1} onChange={(e) => setA("line1", e.target.value)} /></div>
      <div><label className="label" htmlFor="a-sub">Suburb</label><input id="a-sub" className="field" value={a.suburb} onChange={(e) => setA("suburb", e.target.value)} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="a-st">State</label><input id="a-st" className="field" value={a.state} onChange={(e) => setA("state", e.target.value.toUpperCase())} /></div>
        <div><label className="label" htmlFor="a-pc">Postcode</label><input id="a-pc" className="field" inputMode="numeric" value={a.postcode} onChange={(e) => setA("postcode", e.target.value)} /></div>
      </div>
      <p className="text-[13px] text-muted sm:col-span-2">Your phone number and address are encrypted in our database.</p>
      <div className="sm:col-span-2"><button className="press rounded-[3px] bg-ink px-6 py-3 font-semibold text-white">Save details</button></div>
    </form>
  );
}

function Privacy() {
  const { show } = useToast();
  const { signOut } = useSession();
  const router = useRouter();
  const [optIn, setOptIn] = useState<boolean | null>(null);
  const [confirm, setConfirm] = useState("");
  useEffect(() => {
    apiFetch<{ marketingOptIn: boolean }>("/account/profile").then((p) => setOptIn(p.marketingOptIn)).catch(() => {});
  }, []);
  return (
    <div className="max-w-2xl space-y-8">
      <section className="rounded-[4px] border border-line p-5">
        <h3 className="font-semibold">Marketing emails</h3>
        <label className="mt-3 flex items-center gap-3 text-[15px]">
          <input
            type="checkbox"
            className="h-4 w-4 accent-brand"
            checked={!!optIn}
            disabled={optIn === null}
            onChange={async (e) => {
              const r = await apiFetch<{ marketingOptIn: boolean }>("/account/marketing", { method: "PUT", json: { optIn: e.target.checked } });
              setOptIn(r.marketingOptIn);
              show(r.marketingOptIn ? "You're subscribed" : "You're unsubscribed");
            }}
          />
          Send me new arrivals and offers
        </label>
        <p className="mt-2 text-[13px] text-muted">Order and delivery emails are always sent; they aren't marketing.</p>
      </section>
      <section className="rounded-[4px] border border-line p-5">
        <h3 className="font-semibold">Download your data</h3>
        <p className="mt-1 text-[14px] text-muted">A JSON file with your profile, orders and email consents.</p>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- API route needs a full navigation */}
        <a href="/api/account/export" className="press mt-4 inline-block rounded-[3px] border border-ink px-5 py-2.5 text-[14px] font-semibold">Download my data</a>
      </section>
      <section className="rounded-[4px] border border-bad/30 bg-bad-soft/40 p-5">
        <h3 className="font-semibold text-bad">Delete your account</h3>
        <p className="mt-1 text-[14px] text-ink-2">This removes your profile, saved addresses and wishlist. Past orders are kept without your name or address because we must keep sales records for tax. This can't be undone.</p>
        <label htmlFor="del" className="label mt-4">Type DELETE to confirm</label>
        <div className="flex gap-2">
          <input id="del" className="field max-w-[200px]" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <button
            disabled={confirm !== "DELETE"}
            onClick={async () => {
              await apiFetch("/account/delete", { method: "POST" });
              await signOut();
              router.push("/");
            }}
            className="press rounded-[4px] bg-bad px-5 font-semibold text-white disabled:opacity-40"
          >
            Delete account
          </button>
        </div>
      </section>
    </div>
  );
}

export function AccountHome() {
  const { user } = useRequireUser();
  const { signOut } = useSession();
  const router = useRouter();
  const [tab, setTab] = useState<"orders" | "details" | "privacy">("orders");
  if (!user) return <div className="mx-auto max-w-5xl px-4 py-16 text-muted">Loading…</div>;
  const isStaff = user.roles.some((r) => r !== "Customer");
  return (
    <div className="mx-auto max-w-5xl px-4 pt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[2.2rem]">Hi {user.firstName}</h1>
          <p className="text-muted">{user.email}</p>
        </div>
        <div className="flex gap-2">
          {isStaff && <Link href="/admin" className="press rounded-[3px] bg-ink px-5 py-2.5 text-[14px] font-semibold text-white">Open admin</Link>}
          <button onClick={async () => { await signOut(); router.push("/"); }} className="press rounded-[3px] border border-line px-5 py-2.5 text-[14px] font-semibold hover:border-ink">Sign out</button>
        </div>
      </div>
      <div role="tablist" className="mt-8 flex gap-1 border-b border-line">
        {([["orders", "Orders"], ["details", "Details and address"], ["privacy", "Privacy and emails"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`-mb-px border-b-2 px-4 py-3 text-[15px] font-medium ${tab === k ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"}`}>{l}</button>
        ))}
      </div>
      <div role="tabpanel" className="pt-6">
        {tab === "orders" && <OrdersList />}
        {tab === "details" && <Details />}
        {tab === "privacy" && <Privacy />}
      </div>
    </div>
  );
}

const STEPS = ["Paid", "Packing", "Shipped", "Delivered"] as const;

export function OrderDetail({ orderNumber }: { orderNumber: string }) {
  useRequireUser();
  const [o, setO] = useState<Order | null | undefined>(undefined);
  const [ret, setRet] = useState(false);
  const [reason, setReason] = useState("faulty");
  const [sel, setSel] = useState<number[]>([]);
  const [err, setErr] = useState<string>();
  useEffect(() => {
    apiFetch<Order>(`/orders/${orderNumber}`).then(setO).catch(() => setO(null));
  }, [orderNumber]);
  if (o === undefined) return <div className="mx-auto max-w-4xl px-4 py-16 text-muted">Loading…</div>;
  if (o === null) return <div className="mx-auto max-w-4xl px-4 py-16"><h1 className="text-2xl">Order not found</h1><Link href="/account" className="mt-4 inline-block underline">Back to your orders</Link></div>;
  const stepIdx = STEPS.indexOf(o.status as (typeof STEPS)[number]);

  return (
    <div className="mx-auto max-w-4xl px-4 pt-8">
      <Link href="/account" className="text-[14px] text-muted hover:text-ink">← Your orders</Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-[2rem]">Order {o.orderNumber}</h1>
        <StatusBadge status={o.status} />
      </div>
      <p className="text-muted">Placed {dateFmt.format(new Date(o.placedAt))}</p>

      {stepIdx >= 0 && (
        <ol className="mt-8 grid grid-cols-4 gap-2" aria-label="Delivery progress">
          {STEPS.map((s, i) => (
            <li key={s} className="text-[13px]">
              <span className={`block h-1.5 rounded-full ${i <= stepIdx ? "bg-brand" : "bg-stone-2"}`} />
              <span className={`mt-2 block ${i <= stepIdx ? "font-semibold" : "text-muted"}`}>{s}</span>
            </li>
          ))}
        </ol>
      )}
      {o.trackingNumber && (
        <p className="mt-6 rounded-[4px] bg-stone p-4 text-[15px]">
          {o.carrier} tracking: <a className="font-semibold text-brand underline underline-offset-4" href={trackingUrl(o.trackingNumber)} target="_blank" rel="noreferrer">{o.trackingNumber}</a>
        </p>
      )}

      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_280px]">
        <ul className="divide-y divide-line border-y border-line">
          {o.lines.map((l) => (
            <li key={l.variantId} className="flex items-center gap-4 py-4">
              {ret && <input type="checkbox" aria-label={`Return ${l.productName}`} className="h-4 w-4 accent-brand" checked={sel.includes(l.variantId)} onChange={(e) => setSel(e.target.checked ? [...sel, l.variantId] : sel.filter((x) => x !== l.variantId))} />}
              <span className="relative h-24 w-18 shrink-0 overflow-hidden rounded-[3px] bg-stone"><Image src={l.image} alt="" fill sizes="72px" className="object-cover" /></span>
              <span className="flex-1 text-[15px]"><span className="block font-medium">{l.productName}</span><span className="text-[14px] text-muted">{l.colour} / {l.size} × {l.quantity}</span></span>
              <span className="font-medium">{formatCents(l.unitPriceCents * l.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="space-y-4 text-[15px]">
          <dl className="space-y-1.5 rounded-[4px] bg-stone p-5">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatCents(o.subtotalCents)}</dd></div>
            {o.discountCents > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>−{formatCents(o.discountCents)}</dd></div>}
            <div className="flex justify-between"><dt>{o.shippingMethod}</dt><dd>{o.shippingCents ? formatCents(o.shippingCents) : "Free"}</dd></div>
            <div className="flex justify-between border-t border-line pt-2 font-semibold"><dt>Total</dt><dd>{formatCents(o.totalCents)}</dd></div>
            {o.refundedCents > 0 && <div className="flex justify-between text-ok"><dt>Refunded</dt><dd>{formatCents(o.refundedCents)}</dd></div>}
          </dl>
          <div className="rounded-[4px] border border-line p-5 text-[14px]">
            <p className="font-semibold">Delivery address</p>
            <p className="mt-1 text-ink-2">{o.customerName}<br />{o.shippingAddress.line1}<br />{o.shippingAddress.suburb} {o.shippingAddress.state} {o.shippingAddress.postcode}</p>
          </div>
          {["Delivered", "Shipped"].includes(o.status) && !ret && (
            <button onClick={() => setRet(true)} className="press w-full rounded-[3px] border border-ink py-3 font-semibold">Return items</button>
          )}
        </div>
      </div>

      {ret && (
        <form
          className="mt-8 max-w-xl space-y-4 rounded-[4px] border border-line p-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setErr(undefined);
            if (!sel.length) return setErr("Tick the items you want to return.");
            try {
              setO(await apiFetch<Order>(`/orders/${o.orderNumber}/returns`, { method: "POST", json: { reason, variantIds: sel } }));
              setRet(false);
            } catch (x) {
              setErr(x instanceof ApiError ? x.message : "Couldn't request the return.");
            }
          }}
        >
          <h2 className="text-lg">Request a return</h2>
          <p className="text-[14px] text-muted">Tick the items above, then tell us why.</p>
          <div>
            <label htmlFor="reason" className="label">Reason</label>
            <select id="reason" className="field" value={reason} onChange={(e) => setReason(e.target.value)}>
              <option value="faulty">Faulty or damaged</option>
              <option value="wrong-item">Wrong item sent</option>
              <option value="not-as-described">Not as described</option>
              <option value="change-of-mind">Change of mind</option>
            </select>
          </div>
          {err && <p role="alert" className="rounded-[3px] bg-bad-soft p-3 text-[14px] text-bad">{err}</p>}
          <div className="flex gap-2">
            <button className="press rounded-[3px] bg-brand px-6 py-3 font-semibold text-white">Request return</button>
            <button type="button" onClick={() => setRet(false)} className="px-4 text-[14px] underline">Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
