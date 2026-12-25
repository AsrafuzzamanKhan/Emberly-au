"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Product } from "@/lib/types";
import { formatCents, formatShort } from "@/lib/money";
import { store } from "@/lib/config";
import { useCart, useToast, useWishlist } from "@/components/providers";
import { QtyStepper } from "./cart-drawer";
import { ChevronDown, HeartIcon, ReturnIcon, StarIcon, TruckIcon } from "@/components/ui/icons";

const LENS: Record<number, string> = {
  0: "Category 0: fashion spectacles, very low sun glare reduction",
  1: "Category 1: limited sun glare reduction",
  2: "Category 2: medium sun glare reduction, good UV protection",
  3: "Category 3: high sun glare reduction, good UV protection",
  4: "Category 4: very high sun glare reduction. Not for driving",
};

function Disclosure({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="group border-b border-line">
      <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown size={18} className="transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="pb-5 text-[15px] leading-relaxed text-ink-2">{children}</div>
    </details>
  );
}

function Specs({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[minmax(110px,auto)_1fr] gap-x-4 gap-y-2 text-[14px]">
      {rows.filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ProductDetail({ product, categoryName }: { product: Product; categoryName: string }) {
  const colours = useMemo(() => [...new Map(product.variants.map((v) => [v.colour, v.colourHex])).entries()], [product]);
  const sizes = useMemo(() => [...new Set(product.variants.map((v) => v.size))], [product]);
  const firstInStock = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const [colour, setColour] = useState(firstInStock.colour);
  const [size, setSize] = useState<string | null>(sizes.length === 1 ? sizes[0] : null);
  const [qty, setQty] = useState(1);
  const [img, setImg] = useState(0);
  const [sizeError, setSizeError] = useState(false);
  const cart = useCart();
  const { show } = useToast();
  const wish = useWishlist();
  const a = product.attributes;

  const variant = product.variants.find((v) => v.colour === colour && v.size === size) ?? null;
  const shownPrice = variant ?? product.variants.find((v) => v.colour === colour) ?? product.variants[0];
  const stockFor = (s: string) => product.variants.find((v) => v.colour === colour && v.size === s)?.stock ?? 0;
  const saved = wish.has(product.id);

  const addToBag = () => {
    if (!variant) {
      setSizeError(true);
      return;
    }
    const added = cart.add({
      variantId: variant.id, productId: product.id, slug: product.slug, name: product.name, image: product.images[0], size: variant.size, colour: variant.colour,
      priceCents: variant.priceCents, quantity: qty, maxQty: Math.min(10, variant.stock), hygieneFinalSale: product.hygieneFinalSale,
    });
    if (added) show(`Added to your bag`, { label: "View bag", onClick: cart.openDrawer });
  };

  return (
    <div className="grid gap-8 md:grid-cols-[1.15fr_1fr] lg:gap-14">
      {/* gallery */}
      <div className="md:sticky md:top-36 md:self-start">
        <div className="flex gap-3">
          {product.images.length > 1 && (
            <ul className="hidden w-20 shrink-0 flex-col gap-3 md:flex">
              {product.images.map((src, i) => (
                <li key={src}>
                  <button onClick={() => setImg(i)} aria-label={`Show photo ${i + 1}`} data-selected={img === i} className="picker-ring relative block aspect-[3/4] w-full overflow-hidden rounded-[3px] bg-stone">
                    <Image src={src} alt="" fill sizes="80px" className="object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="relative flex-1">
            <div
              className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-[4px] md:overflow-hidden"
              onScroll={(e) => {
                const el = e.currentTarget;
                setImg(Math.round(el.scrollLeft / el.clientWidth));
              }}
            >
              {product.images.map((src, i) => (
                <div key={src} className={`relative aspect-[3/4] w-full shrink-0 snap-center bg-stone ${i !== img ? "md:hidden" : ""}`}>
                  <Image src={src} alt={i === 0 ? product.name : `${product.name}, photo ${i + 1}`} fill priority={i === 0} sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
                </div>
              ))}
            </div>
            {product.images.length > 1 && (
              <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 md:hidden" aria-hidden>
                {product.images.map((_, i) => (
                  <span key={i} className={`h-1.5 rounded-full transition-all ${img === i ? "w-5 bg-white" : "w-1.5 bg-white/60"}`} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* buy box */}
      <div>
        <p className="text-[14px] text-muted">{categoryName}</p>
        <h1 className="mt-1 text-[2rem] leading-[1.05] md:text-[2.5rem]">{product.name}</h1>
        {product.reviewCount > 0 && (
          <p className="mt-3 flex items-center gap-1.5 text-[14px]">
            <span className="flex text-marigold" aria-hidden>{Array.from({ length: 5 }, (_, i) => <StarIcon key={i} className={i < Math.round(product.rating) ? "" : "opacity-25"} />)}</span>
            <span className="font-medium">{product.rating.toFixed(1)}</span>
            <span className="text-muted">({product.reviewCount} reviews)</span>
          </p>
        )}

        <div className="mt-5 flex items-baseline gap-3">
          <span className={`text-[1.75rem] font-semibold tabular-nums ${shownPrice.compareAtCents ? "text-brand" : ""}`}>{formatCents(shownPrice.priceCents)}</span>
          {shownPrice.compareAtCents && <span className="text-[17px] text-muted line-through">Was {formatCents(shownPrice.compareAtCents)}</span>}
        </div>
        <p className="mt-1 text-[13px] text-muted">
          {store.gstRegistered ? "Includes GST." : "No GST included."} Or 4 interest-free payments of {formatCents(Math.ceil(shownPrice.priceCents / 4))} with Afterpay.
        </p>

        {/* colour */}
        <fieldset className="mt-7">
          <legend className="mb-3 text-[15px]"><span className="font-semibold">Colour:</span> {colour}</legend>
          <div className="flex flex-wrap gap-3">
            {colours.map(([name, hex]) => {
              const anyStock = product.variants.some((v) => v.colour === name && v.stock > 0);
              return (
                <button
                  key={name}
                  onClick={() => { setColour(name); setSizeError(false); }}
                  aria-pressed={colour === name}
                  aria-label={`${name}${anyStock ? "" : ", sold out"}`}
                  title={name}
                  data-selected={colour === name}
                  className={`picker-ring press h-10 w-10 rounded-full border border-black/15 ${anyStock ? "" : "opacity-40"}`}
                  style={{ background: hex }}
                />
              );
            })}
          </div>
        </fieldset>

        {/* size */}
        <fieldset className="mt-7">
          <div className="mb-3 flex items-center justify-between">
            <legend className="text-[15px]"><span className="font-semibold">Size:</span> {size ?? "Choose a size"}</legend>
            <Link href="/size-guide" className="text-[14px] underline underline-offset-4">Size guide</Link>
          </div>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {sizes.map((s) => {
              const st = stockFor(s);
              const soldOut = st <= 0;
              return (
                <button
                  key={s}
                  disabled={soldOut}
                  onClick={() => { setSize(s); setQty(1); setSizeError(false); }}
                  aria-pressed={size === s}
                  aria-label={`${s}${soldOut ? ", sold out" : st <= 3 ? `, only ${st} left` : ""}`}
                  data-selected={size === s}
                  className={`picker-ring press relative h-12 rounded-[3px] border text-[14px] font-medium transition-colors ${
                    size === s ? "border-ink bg-ink text-white" : soldOut ? "cursor-not-allowed border-line bg-stone text-muted line-through" : "border-line hover:border-ink"
                  } ${sizes.length === 1 ? "col-span-2" : ""}`}
                >
                  {s}
                </button>
              );
            })}
          </div>
          {sizeError && <p role="alert" className="mt-2 text-[14px] font-medium text-bad">Choose a size to add this to your bag.</p>}
          {variant && variant.stock > 0 && variant.stock <= 3 && (
            <p className="mt-3 text-[14px] font-medium text-warn">Only {variant.stock} left in {variant.colour}, size {variant.size}</p>
          )}
        </fieldset>

        <div className="mt-7 flex items-center gap-3">
          <QtyStepper value={qty} max={variant ? Math.min(10, variant.stock) : 10} onChange={setQty} label={product.name} />
          <button
            onClick={addToBag}
            disabled={!!variant && variant.stock <= 0}
            className="press h-13 flex-1 rounded-[3px] bg-brand px-6 text-[16px] font-semibold text-white hover:bg-brand-deep disabled:bg-muted"
          >
            Add to bag
          </button>
          <button
            onClick={() => {
              const on = wish.toggle(product.id);
              if (on !== null) show(on ? "Saved to your wishlist" : "Removed from your wishlist");
            }}
            aria-pressed={saved}
            aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
            className="press grid h-13 w-13 shrink-0 place-items-center rounded-[3px] border border-line hover:border-ink"
          >
            <HeartIcon filled={saved} className={saved ? "text-brand" : ""} />
          </button>
        </div>

        <ul className="mt-6 space-y-3 rounded-[4px] bg-stone p-5 text-[14px]">
          <li className="flex gap-3">
            <TruckIcon className="shrink-0 text-brand" />
            <span>
              <strong className="font-semibold">Australia Post delivery.</strong> Free Parcel Post over {formatShort(store.freeShippingThresholdCents)}, Express Post and Parcel Lockers available. Exact cost and timing show at checkout before you pay.
              {product.source === "dropship" && " Ships directly from our Australian partner warehouse."}
            </span>
          </li>
          <li className="flex gap-3">
            <ReturnIcon className="shrink-0 text-brand" />
            <span>
              {product.hygieneFinalSale ? (
                <><strong className="font-semibold">Hygiene item: final sale for change of mind.</strong> Faulty items can always be returned under Australian Consumer Law.</>
              ) : (
                <><strong className="font-semibold">{store.changeOfMindReturnDays}-day change-of-mind returns</strong> on unworn items with tags. Faulty items always covered.</>
              )}{" "}
              <Link href="/returns" className="underline underline-offset-2">Returns policy</Link>
            </span>
          </li>
        </ul>

        <div className="mt-6 border-t border-line">
          <Disclosure title="Description" defaultOpen>
            <p>{product.description}</p>
          </Disclosure>

          {product.categorySlug === "sarees" && (
            <Disclosure title="Saree details" defaultOpen>
              <Specs rows={[["Fabric", a.fabric as string], ["Saree length", a.sareeLength as string], ["Blouse piece", a.blousePiece as string], ["Work", a.work as string], ["Occasion", a.occasion as string]]} />
            </Disclosure>
          )}
          {product.categorySlug === "panjabi-and-kurta" && (
            <Disclosure title="Fit and fabric">
              <Specs rows={[["Fabric", a.fabric as string], ["Fit", a.fit as string], ["Occasion", a.occasion as string]]} />
            </Disclosure>
          )}
          {product.categorySlug === "tupi" && (
            <Disclosure title="Sizing">
              <Specs rows={[["Material", a.material as string], ["Sizing", a.sizing as string]]} />
            </Disclosure>
          )}
          {product.categorySlug === "beauty" && (
            <Disclosure title="Ingredients" defaultOpen>
              <p className="text-[14px]">{a.ingredients as string}</p>
              <p className="mt-3 text-[13px] text-muted">Net content {a.netContent as string}. Patch test before first use. Ingredients listed in accordance with the Cosmetics Information Standard 2020.</p>
            </Disclosure>
          )}
          {product.categorySlug === "sunglasses" && (
            <Disclosure title="Lens and protection" defaultOpen>
              <Specs rows={[["Lens category", LENS[Number(a.lensCategory)]], ["Tested to", a.standard as string], ["UV protection", a.uvProtection as string], ["Frame", a.frame as string]]} />
              {Number(a.lensCategory) === 4 && <p className="mt-3 rounded-[3px] bg-warn-soft p-3 text-[14px] font-medium text-warn">Not suitable for driving at any time.</p>}
            </Disclosure>
          )}
          {!["beauty", "sunglasses"].includes(product.categorySlug) && (
            <Disclosure title="Fabric and care">
              <Specs rows={[["Fabric", a.fabric as string], ["Care", a.care as string], ["Origin", product.countryOfOrigin]]} />
            </Disclosure>
          )}
          {["beauty", "sunglasses"].includes(product.categorySlug) && (
            <Disclosure title="Product information">
              <Specs rows={[["Origin", product.countryOfOrigin], ["SKU", variant?.sku ?? shownPrice.sku]]} />
            </Disclosure>
          )}
        </div>
      </div>
    </div>
  );
}
