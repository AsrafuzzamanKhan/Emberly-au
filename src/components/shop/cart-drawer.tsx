"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useCart } from "@/components/providers";
import { formatCents } from "@/lib/money";
import { store } from "@/lib/config";
import { BagIcon, CloseIcon, MinusIcon, PlusIcon } from "@/components/ui/icons";

export function QtyStepper({ value, max, onChange, label }: { value: number; max: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="inline-flex h-9 items-center rounded-[3px] border border-line" role="group" aria-label={`Quantity for ${label}`}>
      <button className="press grid h-9 w-9 place-items-center disabled:opacity-30" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Decrease quantity">
        <MinusIcon size={16} />
      </button>
      <span className="w-6 text-center text-sm tabular-nums" aria-live="polite">{value}</span>
      <button className="press grid h-9 w-9 place-items-center disabled:opacity-30" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity">
        <PlusIcon size={16} />
      </button>
    </div>
  );
}

export function FreeShippingBar({ subtotal }: { subtotal: number }) {
  const left = store.freeShippingThresholdCents - subtotal;
  const pct = Math.min(100, (subtotal / store.freeShippingThresholdCents) * 100);
  return (
    <div>
      <p className="text-[13px]">
        {left > 0 ? <>You're {formatCents(left)} away from free delivery</> : <>Free standard delivery unlocked</>}
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-2">
        <div className="h-full rounded-full bg-marigold transition-[width] duration-300" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function CartDrawer() {
  const cart = useCart();
  const closeRef = useRef<HTMLButtonElement>(null);
  const open = cart.drawerOpen;

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cart.closeDrawer();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, [open, cart]);

  return (
    <div aria-hidden={!open} inert={!open}>
      <div className="sheet-backdrop fixed inset-0 z-[60] bg-black/40" data-open={open} onClick={cart.closeDrawer} style={{ pointerEvents: open ? "auto" : "none" }} />
      <aside role="dialog" aria-modal="true" aria-label="Your bag" className="sheet-right fixed inset-y-0 right-0 z-[61] flex w-full max-w-[440px] flex-col bg-white shadow-2xl" data-open={open}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-xl">Your bag {cart.count > 0 && <span className="text-muted">({cart.count})</span>}</h2>
          <button ref={closeRef} onClick={cart.closeDrawer} className="press -mr-2 rounded-[3px] p-2 hover:bg-stone" aria-label="Close bag">
            <CloseIcon />
          </button>
        </div>

        {cart.lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-stone"><BagIcon size={28} /></span>
            <p className="text-lg font-medium">Your bag is empty</p>
            <p className="text-sm text-muted">Start with the festive edit or our everyday tees.</p>
            <Link href="/shop?new=1" onClick={cart.closeDrawer} className="press rounded-[3px] bg-ink px-6 py-3 text-sm font-medium text-white">
              Shop new arrivals
            </Link>
          </div>
        ) : (
          <>
            <div className="border-b border-line px-5 py-4">
              <FreeShippingBar subtotal={cart.subtotalCents} />
            </div>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {cart.lines.map((l) => (
                <li key={l.variantId} className="flex gap-4 py-4">
                  <Link href={`/product/${l.slug}`} onClick={cart.closeDrawer} className="relative h-28 w-21 shrink-0 overflow-hidden rounded-[3px] bg-stone">
                    <Image src={l.image} alt={l.name} fill sizes="84px" className="object-cover" />
                  </Link>
                  <div className="flex flex-1 flex-col">
                    <div className="flex justify-between gap-2">
                      <Link href={`/product/${l.slug}`} onClick={cart.closeDrawer} className="text-[15px] font-medium leading-snug">{l.name}</Link>
                      <span className="text-[15px] font-semibold tabular-nums">{formatCents(l.priceCents * l.quantity)}</span>
                    </div>
                    <p className="mt-1 text-[13px] text-muted">{l.colour} / {l.size}</p>
                    {l.hygieneFinalSale && <p className="mt-1 text-[12px] text-warn">Hygiene item: no change-of-mind returns</p>}
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <QtyStepper value={l.quantity} max={l.maxQty} onChange={(n) => cart.setQty(l.variantId, n)} label={l.name} />
                      <button onClick={() => cart.remove(l.variantId)} className="text-[13px] text-muted underline-offset-4 hover:text-ink hover:underline">Remove</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="space-y-3 border-t border-line bg-stone/60 px-5 py-5">
              <div className="flex justify-between text-[15px]">
                <span>Subtotal</span>
                <span className="font-semibold tabular-nums">{formatCents(cart.subtotalCents)}</span>
              </div>
              <p className="text-[13px] text-muted">Delivery and discount codes are added at checkout.</p>
              {/* not animated: checkout link (plan 12.2) */}
              <Link href="/checkout" onClick={cart.closeDrawer} className="block rounded-[3px] bg-brand py-3.5 text-center text-[15px] font-semibold text-white hover:bg-brand-deep">
                Checkout
              </Link>
              <Link href="/cart" onClick={cart.closeDrawer} className="block py-1 text-center text-sm underline underline-offset-4">View bag</Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
