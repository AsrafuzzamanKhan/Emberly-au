"use client";

import Link from "next/link";
import type { Product } from "@/lib/types";
import { useWishlist } from "@/components/providers";
import { ProductGrid } from "./product-card";

export function WishlistGrid({ products }: { products: Product[] }) {
  const { ids } = useWishlist();
  const saved = products.filter((p) => ids.includes(p.id));
  if (!saved.length)
    return (
      <div className="rounded-[4px] bg-stone px-6 py-16 text-center">
        <p className="text-xl font-semibold">No saved items yet</p>
        <p className="mt-2 text-muted">Tap the heart on any product to keep it here.</p>
        <Link href="/shop" className="press mt-6 inline-block rounded-[3px] bg-brand px-7 py-3.5 font-semibold text-white">Browse the shop</Link>
      </div>
    );
  return <ProductGrid products={saved} />;
}
