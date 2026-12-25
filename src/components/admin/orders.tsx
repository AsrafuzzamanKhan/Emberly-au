"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/client-api";
import { formatCents } from "@/lib/money";
import { store } from "@/lib/config";
import type { Order, OrderStatus } from "@/lib/types";
import { useSession, useToast } from "@/components/providers";
import { StatusBadge, statusLabel, trackingUrl } from "@/components/shop/status";
import { CloseIcon, SearchIcon } from "@/components/ui/icons";
import { btn, PageHead, Panel, td, th } from "./shell";

interface Dashboard {
  revenue30dCents: number;
  orders30d: number;
  toPack: number;
  returnsOpen: number;
  averageOrderCents: number;
  salesByDay: { date: string; cents: number }[];
  lowStock: { productId: number; name: string; sku: string; stock: number }[];
  customers: number;
}

const dt = new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const FILTERS: (OrderStatus | "All" | "ToPack")[] = ["Paid", "Packing", "ToPack", "All", "Shipped", "Delivered", "ReturnRequested", "Refunded", "Cancelled", "PendingPayment"];
// "reject" opens the reason form; everything else is one click. Approve and reject both email the customer.
const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string; style: keyof typeof btn; reject?: boolean; toast: string }[]>> = {
  Paid: [
    { to: "Packing", label: "Approve order", style: "primary", toast: "Order approved. Customer emailed." },
    { to: "Cancelled", label: "Reject order", style: "danger", reject: true, toast: "Order rejected, refunded and customer emailed." },
  ],
  Packing: [{ to: "Cancelled", label: "Reject order", style: "danger", reject: true, toast: "Order rejected, refunded and customer emailed." }],
  Shipped: [{ to: "Delivered", label: "Mark delivered", style: "ghost", toast: "Order marked delivered" }],
  ReturnRequested: [{ to: "Delivered", label: "Decline return", style: "ghost", toast: "Return declined" }],
  PendingPayment: [{ to: "Cancelled", label: "Cancel unpaid order", style: "danger", toast: "Unpaid order cancelled and stock released" }],
};
const REJECT_REASONS = ["Out of stock", "Item damaged or faulty in our warehouse", "We can't deliver to this address", "Payment flagged as suspicious"];

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <Panel className="p-4">
      <p className="text-[13px] text-muted">{label}</p>
      <p className="mt-1 font-display text-[1.6rem] font-bold tabular-nums">{value}</p>
      {note && <p className="text-[12px] text-muted">{note}</p>}
    </Panel>
  );
}

function SalesBars({ data }: { data: Dashboard["salesByDay"] }) {
  const max = Math.max(1, ...data.map((d) => d.cents));
  return (
    <Panel className="p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-[15px] font-semibold">Sales, last 14 days</h2>
        <span className="text-[13px] text-muted">{formatCents(data.reduce((a, d) => a + d.cents, 0))}</span>
      </div>
      <div className="flex h-28 items-end gap-1.5" role="img" aria-label="Daily sales bar chart">
        {data.map((d) => (
          <div key={d.date} className="group relative flex-1">
            <div className="rounded-t bg-brand/80 group-hover:bg-brand" style={{ height: `${Math.max(3, (d.cents / max) * 112)}px` }} />
            <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink px-1.5 py-0.5 text-[11px] text-white group-hover:block">
              {d.date.slice(5)}: {formatCents(d.cents)}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-muted"><span>{data[0]?.date.slice(5)}</span><span>Today</span></div>
    </Panel>
  );
}

function PackingSlip(o: Order) {
  const w = window.open("", "_blank", "width=720,height=900");
  if (!w) return;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  w.document.write(`<!doctype html><title>Packing slip ${esc(o.orderNumber)}</title>
  <style>body{font:14px system-ui;margin:40px;color:#1f1a1c}h1{font-size:22px;margin:0}table{width:100%;border-collapse:collapse;margin-top:24px}td,th{border-bottom:1px solid #ddd;padding:8px;text-align:left}.m{color:#776e72}</style>
  <h1>${esc(store.name)}: packing slip</h1><p class="m">Order ${esc(o.orderNumber)} · ${new Date(o.placedAt).toLocaleDateString("en-AU")} · ${esc(o.shippingMethod)}</p>
  <p><strong>Ship to</strong><br>${esc(o.customerName)}<br>${esc(o.shippingAddress.line1)}${o.shippingAddress.line2 ? "<br>" + esc(o.shippingAddress.line2) : ""}<br>${esc(o.shippingAddress.suburb)} ${esc(o.shippingAddress.state)} ${esc(o.shippingAddress.postcode)}</p>
  <table><tr><th>SKU</th><th>Item</th><th>Colour / size</th><th>Qty</th><th>Ships from</th></tr>
  ${o.lines.map((l) => `<tr><td>${esc(l.sku)}</td><td>${esc(l.productName)}</td><td>${esc(l.colour)} / ${esc(l.size)}</td><td>${l.quantity}</td><td>${l.source === "dropship" ? esc(l.supplierName) : "Our stock"}</td></tr>`).join("")}</table>
  <p class="m" style="margin-top:30px">Thank you for shopping with us. Returns: see ${esc(location.origin)}/returns</p>`);
  w.document.close();
  w.focus();
  w.print();
}

function OrderPanel({ id, onClose, onChanged }: { id: number; onClose: () => void; onChanged: () => void }) {
  const { user } = useSession();
  const { show } = useToast();
  const [o, setO] = useState<Order | null>(null);
  const [tracking, setTracking] = useState("");
  const [refund, setRefund] = useState("");
  const [reason, setReason] = useState("");
  const [err, setErr] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const canRefund = user?.roles.includes("SuperAdmin");

  useEffect(() => {
    setO(null);
    setRejecting(false);
    setRejectReason("");
    apiFetch<Order>(`/admin/orders/${id}`).then(setO).catch(() => {});
  }, [id]);

  const act = async (path: string, body: unknown, msg: string) => {
    setBusy(true);
    setErr(undefined);
    try {
      setO(await apiFetch<Order>(`/admin/orders/${id}/${path}`, { method: "POST", json: body }));
      show(msg);
      onChanged();
      return true;
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "That didn't work. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const groups = o ? Object.entries(o.lines.reduce<Record<string, Order["lines"]>>((g, l) => ((g[l.source === "dropship" ? `Dropship: ${l.supplierName}` : "Our stock (pack here)"] ??= []).push(l), g), {})) : [];

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Order details">
      <div className="sheet-backdrop absolute inset-0 bg-black/30" data-open="true" onClick={onClose} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-xl flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold">{o?.orderNumber ?? "Loading…"}</h2>
            {o && <StatusBadge status={o.status} />}
          </div>
          <button onClick={onClose} aria-label="Close order" className="press rounded-[3px] p-2 hover:bg-stone"><CloseIcon /></button>
        </div>
        {o && (
          <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 text-[14px]">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[12px] text-muted">Customer</p>
                <p className="font-medium">{o.customerName}</p>
                <p>{o.email}</p>
                <p>{o.phone}</p>
                <p className="mt-1 text-[12px] text-muted">{o.customerId ? "Has account" : "Guest checkout"}</p>
              </div>
              <div>
                <p className="text-[12px] text-muted">Ship to ({o.shippingMethod})</p>
                <p>{o.shippingAddress.line1}{o.shippingAddress.line2 ? `, ${o.shippingAddress.line2}` : ""}</p>
                <p>{o.shippingAddress.suburb} {o.shippingAddress.state} {o.shippingAddress.postcode}</p>
              </div>
            </div>

            {groups.map(([g, lines]) => (
              <div key={g}>
                <p className="mb-2 text-[13px] font-semibold">{g}</p>
                <ul className="divide-y divide-line rounded-[3px] border border-line">
                  {lines.map((l) => (
                    <li key={l.variantId} className="flex items-center gap-3 p-2.5">
                      <span className="relative h-12 w-9 shrink-0 overflow-hidden rounded bg-stone"><Image src={l.image} alt="" fill sizes="36px" className="object-cover" /></span>
                      <span className="flex-1"><span className="block font-medium">{l.productName}</span><span className="text-[12px] text-muted">{l.colour}, size {l.size}. SKU {l.sku}</span></span>
                      <span className="tabular-nums">{l.quantity} × {formatCents(l.unitPriceCents)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <dl className="space-y-1 rounded-[3px] bg-stone p-3">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatCents(o.subtotalCents)}</dd></div>
              {o.discountCents > 0 && <div className="flex justify-between"><dt>Discount {o.discountCode}</dt><dd>−{formatCents(o.discountCents)}</dd></div>}
              <div className="flex justify-between"><dt>Delivery</dt><dd>{formatCents(o.shippingCents)}</dd></div>
              <div className="flex justify-between font-semibold"><dt>Total</dt><dd>{formatCents(o.totalCents)}</dd></div>
              {o.refundedCents > 0 && <div className="flex justify-between text-bad"><dt>Refunded</dt><dd>−{formatCents(o.refundedCents)}</dd></div>}
              <div className="flex justify-between text-[12px] text-muted"><dt>Stripe payment</dt><dd>{o.stripePaymentIntentId ?? "none"}</dd></div>
            </dl>

            {err && <p role="alert" className="rounded-[3px] bg-bad-soft p-3 text-bad">{err}</p>}

            {o.status === "Paid" && !rejecting && (
              <div className="rounded-[4px] border border-marigold/50 bg-marigold-soft/60 p-3.5">
                <p className="font-semibold">This order needs your decision</p>
                <p className="mt-0.5 text-[13px] text-ink-2">Check the items are in stock, then approve it to start packing, or reject it to cancel and refund in full. The customer is emailed either way.</p>
              </div>
            )}

            {rejecting ? (
              <form
                className="space-y-3 rounded-[4px] border border-bad/30 bg-bad-soft/40 p-4"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (await act("status", { status: "Cancelled", note: rejectReason }, NEXT[o.status]!.find((n) => n.reject)!.toast)) setRejecting(false);
                }}
              >
                <p className="font-semibold text-bad">Reject order {o.orderNumber}</p>
                <div className="flex flex-wrap gap-1.5">
                  {REJECT_REASONS.map((r) => (
                    <button type="button" key={r} onClick={() => setRejectReason(r)} aria-pressed={rejectReason === r} className={`rounded-[3px] border px-3 py-1 text-[13px] ${rejectReason === r ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}>{r}</button>
                  ))}
                </div>
                <div>
                  <label htmlFor="reject-reason" className="label">Reason (included in the customer&apos;s email)</label>
                  <textarea id="reject-reason" required maxLength={500} rows={2} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} className="field min-h-0 py-2" />
                </div>
                <ul className="space-y-1 text-[13px] text-ink-2">
                  {o.stripePaymentIntentId && o.totalCents - o.refundedCents > 0 && <li>• A full refund of <strong>{formatCents(o.totalCents - o.refundedCents)}</strong> is sent through Stripe straight away.</li>}
                  <li>• The items go back into stock.</li>
                  <li>• {o.customerName.split(" ")[0]} gets an email at {o.email} with your reason.</li>
                </ul>
                <div className="flex gap-2">
                  <button disabled={busy || !rejectReason.trim()} className={btn.danger}>{busy ? "Rejecting…" : "Reject, refund and email"}</button>
                  <button type="button" onClick={() => setRejecting(false)} className={btn.ghost}>Keep order</button>
                </div>
              </form>
            ) : (
              <div className="flex flex-wrap gap-2">
                {(NEXT[o.status] ?? []).map((n) => (
                  <button key={n.to} disabled={busy} onClick={() => (n.reject ? setRejecting(true) : act("status", { status: n.to }, n.toast))} className={btn[n.style]}>{n.label}</button>
                ))}
                <button onClick={() => PackingSlip(o)} className={btn.ghost}>Print packing slip</button>
              </div>
            )}

            {["Paid", "Packing", "Shipped"].includes(o.status) && (
              <form className="rounded-[3px] border border-line p-3" onSubmit={(e) => { e.preventDefault(); act("tracking", { trackingNumber: tracking, carrier: "Australia Post" }, "Tracking saved and customer emailed"); }}>
                <label htmlFor="tn" className="label">Australia Post tracking number</label>
                {o.trackingNumber && <p className="mb-2">Current: <a href={trackingUrl(o.trackingNumber)} target="_blank" rel="noreferrer" className="text-brand underline">{o.trackingNumber}</a></p>}
                <div className="flex gap-2">
                  <input id="tn" value={tracking} onChange={(e) => setTracking(e.target.value.trim())} placeholder="From MyPost Business" className="field h-10" />
                  <button disabled={busy || tracking.length < 8} className={btn.primary}>Mark shipped</button>
                </div>
              </form>
            )}

            {canRefund && o.stripePaymentIntentId && o.refundedCents < o.totalCents && !["PendingPayment", "Cancelled"].includes(o.status) && (
              <form className="rounded-[3px] border border-line p-3" onSubmit={(e) => { e.preventDefault(); act("refunds", { amountCents: Math.round(parseFloat(refund) * 100), reason }, "Refund sent to Stripe"); }}>
                <p className="label">Refund through Stripe</p>
                <div className="grid grid-cols-[120px_1fr_auto] gap-2">
                  <input aria-label="Refund amount in dollars" inputMode="decimal" value={refund} onChange={(e) => setRefund(e.target.value)} placeholder={(((o.totalCents - o.refundedCents) / 100)).toFixed(2)} className="field h-10" />
                  <input aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (e.g. faulty)" className="field h-10" />
                  <button disabled={busy || !(parseFloat(refund) > 0)} className={btn.danger}>Refund</button>
                </div>
                <p className="mt-1.5 text-[12px] text-muted">Up to {formatCents(o.totalCents - o.refundedCents)}. The order updates when Stripe confirms.</p>
              </form>
            )}

            <div>
              <p className="mb-2 text-[13px] font-semibold">History</p>
              <ol className="space-y-2 border-l-2 border-line pl-4">
                {[...o.history].reverse().map((h, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand" />
                    <p className="font-medium">{statusLabel(h.status)}</p>
                    <p className="text-[12px] text-muted">{dt.format(new Date(h.at))} by {h.by}{h.note ? `: ${h.note}` : ""}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

export function OrdersDashboard() {
  const { user } = useSession();
  const [dash, setDash] = useState<Dashboard | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Paid");
  const [q, setQ] = useState("");
  const [data, setData] = useState<{ items: Order[]; total: number; counts: Record<string, number> } | null>(null);
  const [selected, setSelected] = useState<number | null>(null);

  const load = useCallback(() => {
    apiFetch<Dashboard>("/admin/dashboard").then(setDash).catch(() => {});
    apiFetch<typeof data>(`/admin/orders?status=${filter}&q=${encodeURIComponent(q)}`).then(setData).catch(() => {});
  }, [filter, q]);
  useEffect(() => {
    const t = setTimeout(load, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);
  useEffect(() => {
    window.addEventListener("admin:new-order", load);
    return () => window.removeEventListener("admin:new-order", load);
  }, [load]);

  return (
    <>
      <PageHead title={`Good ${new Date().getHours() < 12 ? "morning" : "afternoon"}, ${user?.firstName ?? ""}`} sub={data ? `${data.counts.Paid ?? 0} awaiting approval · ${data.counts.Packing ?? 0} approved and packing` : " "} />
      {dash && (
        <div className="mb-6 grid gap-4 xl:grid-cols-[1fr_1fr_380px]">
          <div className="grid grid-cols-2 gap-4 xl:col-span-2 xl:grid-cols-4">
            <Stat label="Revenue, 30 days" value={formatCents(dash.revenue30dCents)} note="after refunds" />
            <Stat label="Orders, 30 days" value={String(dash.orders30d)} note={`avg ${formatCents(dash.averageOrderCents)}`} />
            <Stat label="To pack" value={String(dash.toPack)} note="paid, not shipped" />
            <Stat label="Open returns" value={String(dash.returnsOpen)} note={`${dash.customers} customers`} />
            <div className="col-span-2 xl:col-span-4"><SalesBars data={dash.salesByDay} /></div>
          </div>
          <Panel className="p-4">
            <h2 className="mb-3 text-[15px] font-semibold">Low stock</h2>
            {dash.lowStock.length === 0 ? <p className="text-[14px] text-muted">Nothing running low.</p> : (
              <ul className="divide-y divide-line text-[14px]">
                {dash.lowStock.map((l) => (
                  <li key={l.sku} className="flex items-center justify-between gap-3 py-2">
                    <span className="min-w-0"><span className="block truncate">{l.name}</span><span className="text-[12px] text-muted">{l.sku}</span></span>
                    <span className="shrink-0 rounded-[3px] bg-warn-soft px-2 py-0.5 text-[12px] font-semibold text-warn">{l.stock} left</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-3">
          <div className="no-scrollbar flex gap-1 overflow-x-auto">
            {FILTERS.map((f) => (
              <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={`whitespace-nowrap rounded-[3px] px-3 py-1.5 text-[13px] font-medium ${filter === f ? "bg-ink text-white" : "text-ink-2 hover:bg-stone"}`}>
                {f === "All" ? "All" : f === "ToPack" ? "To pack" : statusLabel(f)} <span className="opacity-60">{data?.counts[f] ?? 0}</span>
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <SearchIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input aria-label="Search orders" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order no., name or email" className="field h-9 pl-9 text-[14px]" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead className="border-b border-line bg-stone/50">
              <tr><th className={th}>Order</th><th className={th}>Placed</th><th className={th}>Customer</th><th className={th}>Ships from</th><th className={`${th} text-right`}>Total</th><th className={th}>Status</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data?.items.map((o) => {
                const srcs = [...new Set(o.lines.map((l) => (l.source === "dropship" ? "Dropship" : "Own stock")))];
                return (
                  <tr key={o.id} onClick={() => setSelected(o.id)} className="cursor-pointer hover:bg-stone/60">
                    <td className={td}><button className="font-semibold text-brand hover:underline" onClick={() => setSelected(o.id)}>{o.orderNumber}</button></td>
                    <td className={`${td} text-muted`}>{dt.format(new Date(o.placedAt))}</td>
                    <td className={td}>{o.customerName}<span className="block text-[12px] text-muted">{o.shippingAddress.suburb} {o.shippingAddress.state}</span></td>
                    <td className={td}><div className="flex flex-wrap gap-1">{srcs.map((s) => <span key={s} className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${s === "Dropship" ? "bg-[#e6eefb] text-[#234a8a]" : "bg-stone-2 text-ink-2"}`}>{s}</span>)}</div></td>
                    <td className={`${td} text-right font-medium tabular-nums`}>{formatCents(o.totalCents)}</td>
                    <td className={td}><StatusBadge status={o.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {data && data.items.length === 0 && <p className="p-8 text-center text-muted">No orders here. Nice work.</p>}
        </div>
      </Panel>
      {selected != null && <OrderPanel id={selected} onClose={() => setSelected(null)} onChanged={load} />}
    </>
  );
}
