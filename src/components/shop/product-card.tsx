"use client";

import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { formatCents } from "@/lib/money";
import { useToast, useWishlist } from "@/components/providers";
import { HeartIcon } from "@/components/ui/icons";

export function ProductCard({ product, priority = false, tone = "light" }: { product: Product; priority?: boolean; tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  const wish = useWishlist();
  const { show } = useToast();
  const prices = product.variants.map((v) => v.priceCents);
  const min = Math.min(...prices);
  const compare = product.variants.find((v) => v.priceCents === min)?.compareAtCents;
  const colours = [...new Map(product.variants.map((v) => [v.colour, v.colourHex])).entries()];
  const inStock = product.variants.some((v) => v.stock > 0);
  const lowStock = inStock && product.variants.reduce((a, v) => a + v.stock, 0) <= 6;
  const saved = wish.has(product.id);
  const pct = compare ? Math.round((1 - min / compare) * 100) : 0;

  return (
    <article className="card group relative">
      <Link href={`/product/${product.slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden bg-stone">
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 20vw, (min-width: 768px) 30vw, 48vw"
            className="object-cover"
          />
          {product.images[1] && (
            <Image src={product.images[1]} alt="" fill sizes="(min-width: 1280px) 20vw, (min-width: 768px) 30vw, 48vw" className="card-img-alt object-cover" />
          )}
          {(!inStock || product.isNew) && (
            <span className={`absolute bottom-0 left-0 px-2 py-1 text-[12px] font-medium ${!inStock ? "bg-ink text-white" : "bg-white text-ink"}`}>
              {!inStock ? "Sold out" : "New in"}
            </span>
          )}
        </div>
        <div className="mt-2.5">
          <h3 className={`line-clamp-2 font-sans text-[14.5px] font-normal leading-snug tracking-normal ${dark ? "text-white" : "text-ink"}`}>{product.name}</h3>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-[14.5px]">
            <span className={`font-semibold tabular-nums ${compare ? (dark ? "text-marigold" : "text-alta") : dark ? "text-white" : "text-ink"}`}>{formatCents(min)}</span>
            {compare && <span className={`text-[13px] tabular-nums line-through ${dark ? "text-white/55" : "text-muted"}`}>{formatCents(compare)}</span>}
            {pct > 0 && <span className={`text-[13px] ${dark ? "text-marigold" : "text-alta"}`}>{pct}% off</span>}
          </p>
          <div className="mt-2 flex items-center gap-1" aria-label={`${colours.length} colours`}>
            {colours.slice(0, 5).map(([name, hex]) => (
              <span key={name} title={name} className="h-3 w-3 rounded-full border border-black/15" style={{ background: hex }} />
            ))}
            {colours.length > 5 && <span className={`text-[12px] ${dark ? "text-white/60" : "text-muted"}`}>+{colours.length - 5}</span>}
            {lowStock && <span className={`ml-auto text-[12px] ${dark ? "text-marigold" : "text-warn"}`}>Few left</span>}
          </div>
        </div>
      </Link>
      <button
        onClick={() => {
          const on = wish.toggle(product.id);
          if (on !== null) show(on ? "Saved to your wishlist" : "Removed from your wishlist");
        }}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        className="press absolute right-0 top-0 grid h-9 w-9 place-items-center bg-white/80 text-ink hover:bg-white"
      >
        <HeartIcon size={18} filled={saved} className={saved ? "text-alta" : ""} />
      </button>
    </article>
  );
}

export function ProductGrid({ products, dense = false }: { products: Product[]; dense?: boolean }) {
  return (
    <div className={`grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 md:grid-cols-3 ${dense ? "lg:grid-cols-4 2xl:grid-cols-5" : "lg:grid-cols-4"}`}>
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < 4} />
      ))}
    </div>
  );
}
