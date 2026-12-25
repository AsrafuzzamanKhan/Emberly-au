"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/providers";
import { FreeShippingBar, QtyStepper } from "@/components/shop/cart-drawer";
import { formatCents } from "@/lib/money";
import { PrivateRoute } from "@/components/shop/private-route";

export default function CartPage() {
  return (
    <PrivateRoute>
      <Cart />
    </PrivateRoute>
  );
}

function Cart() {
  const cart = useCart();
  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-8">
      <h1 className="text-[2rem] md:text-[2.4rem]">Your bag</h1>
      {cart.ready && cart.lines.length === 0 ? (
        <div className="mt-8 rounded-[4px] bg-stone px-6 py-16 text-center">
          <p className="text-xl font-semibold">Nothing in your bag yet</p>
          <Link href="/shop" className="press mt-6 inline-block rounded-[3px] bg-brand px-7 py-3.5 font-semibold text-white">Start shopping</Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_360px]">
          <ul className="divide-y divide-line border-y border-line">
            {cart.lines.map((l) => (
              <li key={l.variantId} className="flex gap-4 py-5">
                <Link href={`/product/${l.slug}`} className="relative h-36 w-27 shrink-0 overflow-hidden rounded-[4px] bg-stone">
                  <Image src={l.image} alt={l.name} fill sizes="108px" className="object-cover" />
                </Link>
                <div className="flex flex-1 flex-col">
                  <div className="flex justify-between gap-3">
                    <Link href={`/product/${l.slug}`} className="text-[16px] font-medium">{l.name}</Link>
                    <span className="font-semibold tabular-nums">{formatCents(l.priceCents * l.quantity)}</span>
                  </div>
                  <p className="mt-1 text-[14px] text-muted">{l.colour}, size {l.size}. {formatCents(l.priceCents)} each</p>
                  {l.hygieneFinalSale && <p className="mt-1 text-[13px] text-warn">Hygiene item: no change-of-mind returns</p>}
                  <div className="mt-auto flex items-center gap-5 pt-3">
                    <QtyStepper value={l.quantity} max={l.maxQty} onChange={(n) => cart.setQty(l.variantId, n)} label={l.name} />
                    <button onClick={() => cart.remove(l.variantId)} className="text-[14px] text-muted underline underline-offset-4 hover:text-ink">Remove</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <aside className="h-fit space-y-4 rounded-[4px] bg-stone p-6">
            <FreeShippingBar subtotal={cart.subtotalCents} />
            <div className="flex justify-between border-t border-line pt-4 text-lg font-semibold">
              <span>Subtotal</span><span className="tabular-nums">{formatCents(cart.subtotalCents)}</span>
            </div>
            <p className="text-[13px] text-muted">Delivery cost and time are shown at checkout before you pay.</p>
            <Link href="/checkout" className="block rounded-[3px] bg-brand py-3.5 text-center font-semibold text-white hover:bg-brand-deep">Checkout</Link>
            <Link href="/shop" className="block text-center text-[14px] underline underline-offset-4">Continue shopping</Link>
          </aside>
        </div>
      )}
    </div>
  );
}
