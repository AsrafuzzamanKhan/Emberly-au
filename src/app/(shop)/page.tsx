import Image from "next/image";
import Link from "next/link";
import { getCategories, searchProducts } from "@/lib/catalog";
import { ProductCard, ProductGrid } from "@/components/shop/product-card";
import type { Category } from "@/lib/types";

const u = (id: string, w = 1400) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

// Order the category index the way the shop thinks about it: festive wear first.
const GROUP_ORDER = ["Ethnic wear", "Clothing", "Activewear", "Kids", "Beauty", "Accessories"];

function SectionHead({ title, href, linkLabel = "See all" }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-ink pb-3">
      <h2 className="text-[1.9rem] leading-none md:text-[2.6rem]">{title}</h2>
      {href && (
        <Link href={href} className="shrink-0 text-[14px] underline underline-offset-4 hover:text-brand">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  const [categories, newIn, best, festive] = await Promise.all([
    getCategories(),
    searchProducts({ isNew: true, sort: "newest" }),
    searchProducts({ sort: "featured" }),
    searchProducts({ festive: true }),
  ]);
  const counts = await Promise.all(categories.map((c) => searchProducts({ category: c.slug }).then((r) => r.total)));
  const groups = GROUP_ORDER.map((g) => ({
    name: g,
    cats: categories.map((c, i) => ({ ...c, count: counts[i] })).filter((c) => c.group === g && c.count > 0),
  })).filter((g) => g.cats.length > 0);

  return (
    <>
      {/* ---------- Hero: the clothes first. Two full-bleed photographs, one headline. ---------- */}
      <section className="relative bg-ink">
        <div className="grid h-[78vh] max-h-[820px] min-h-[520px] md:grid-cols-[1.25fr_1fr]">
          <div className="relative">
            <Image src={u("1641699862936-be9f49b1c38d", 1600)} alt="Woman wearing a purple and gold silk saree" fill priority sizes="(min-width: 768px) 56vw, 100vw" className="object-cover object-[50%_25%]" />
          </div>
          <div className="relative hidden md:block">
            <Image src={u("1770359993283-a2c2f386584e", 1200)} alt="Man in a blue cotton panjabi" fill priority sizes="44vw" className="object-cover object-top" />
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent pt-40">
          <div className="mx-auto max-w-[1400px] px-4 pb-10 md:pb-14">
            <h1 className="max-w-[16ch] text-[3rem] leading-[0.95] text-white sm:text-[4rem] lg:text-[5rem]">Dressed for Eid, and every day after</h1>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/shop?festive=1" className="press rounded-[3px] bg-white px-6 py-3.5 text-[15px] font-semibold text-ink hover:bg-marigold-soft">
                Shop the festive edit
              </Link>
              <Link href="/shop?new=1" className="text-[15px] text-white underline underline-offset-[6px] hover:text-marigold-soft">
                New this week
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Category index: names set like a store directory, grouped by department ---------- */}
      <section className="mx-auto max-w-[1400px] px-4 pt-14" aria-labelledby="cats">
        <h2 id="cats" className="sr-only">Shop by category</h2>
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
          {groups.map((g) => (
            <div key={g.name}>
              <p className="mb-2 text-[13px] text-muted">{g.name}</p>
              <ul className="space-y-1">
                {g.cats.map((c: Category & { count: number }) => (
                  <li key={c.slug}>
                    <Link href={`/shop?category=${c.slug}`} className="group font-display text-[1.3rem] leading-tight hover:text-brand md:text-[1.45rem]">
                      <span className="group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">{c.name}</span>
                      <span className="ml-1.5 align-[0.35em] font-sans text-[11px] text-muted tabular-nums">{c.count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- New in ---------- */}
      <section className="mx-auto max-w-[1400px] px-4 pt-16">
        <SectionHead title="New this week" href="/shop?new=1" />
        <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0 xl:grid-cols-5">
          {newIn.items.slice(0, 10).map((p) => (
            <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] md:w-auto">
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Festive band: the one loud moment on the page ---------- */}
      <section className="mt-24 bg-brand text-white" aria-labelledby="festive">
        <div className="mx-auto max-w-[1400px] px-4 py-16 md:py-20">
          <div className="grid gap-8 md:grid-cols-[auto_1fr] md:items-end md:gap-14">
            <p aria-hidden="true" className="font-display text-[5rem] leading-[0.8] text-marigold md:text-[8.5rem]">Festive</p>
            <div className="max-w-xl">
              <h2 id="festive" className="text-[2.3rem] leading-[1.02] md:text-[3.2rem]">Ready for Eid, Puja and wedding season</h2>
              <p className="mt-4 text-[16px] leading-relaxed text-white/80">Silk and jamdani sarees, cotton panjabi and hand-finished tupi. Need it sooner? Choose Express Post at checkout.</p>
              <Link href="/shop?festive=1" className="press mt-7 inline-block rounded-[3px] bg-marigold px-6 py-3.5 text-[15px] font-semibold text-ink hover:bg-marigold-soft">
                Shop the festive edit
              </Link>
            </div>
          </div>
          <div className="no-scrollbar -mx-4 mt-14 flex snap-x gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:px-0">
            {festive.items.slice(0, 4).map((p) => (
              <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] md:w-auto">
                <ProductCard product={p} tone="dark" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Two departments with a reason to visit, as picture + caption ---------- */}
      <section className="mx-auto grid max-w-[1400px] gap-x-5 gap-y-12 px-4 pt-20 md:grid-cols-2">
        {[
          { href: "/shop?category=activewear", img: "1606903037631-f09fd0bd74b4", title: "Activewear", body: "Squat-proof leggings, breathable tanks and run shorts for the gym, the track and the school run.", cta: "Shop activewear", alt: "Woman in mauve activewear training in a studio" },
          { href: "/shop?category=beauty", img: "1512496015851-a90fb38ba796", title: "Beauty", body: "Lipsticks, serums and skincare, every one with its full ingredient list on the page.", cta: "Shop beauty", alt: "Assorted cosmetics on a table" },
        ].map((t) => (
          <Link key={t.href} href={t.href} className="group block">
            <div className="relative aspect-[4/3] overflow-hidden bg-stone">
              <Image src={u(t.img)} alt={t.alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.02]" />
            </div>
            <h3 className="mt-4 text-[2rem] leading-none">{t.title}</h3>
            <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ink-2">{t.body}</p>
            <span className="mt-3 inline-block text-[14px] underline underline-offset-4 group-hover:text-brand">{t.cta}</span>
          </Link>
        ))}
      </section>

      {/* ---------- Best sellers ---------- */}
      <section className="mx-auto max-w-[1400px] px-4 pt-20">
        <SectionHead title="Best sellers" href="/shop" linkLabel="Shop everything" />
        <ProductGrid products={best.items.slice(0, 8)} />
      </section>

      {/* ---------- Departments ---------- */}
      <section className="mx-auto max-w-[1400px] px-4 pt-20" aria-labelledby="depts">
        <h2 id="depts" className="sr-only">Shop by department</h2>
        <div className="grid grid-cols-3 gap-3 md:gap-5">
          {[
            { label: "Women", href: "/shop?dept=women", img: "1617627143750-d86bc21e42bb", alt: "Woman in a pink and orange saree" },
            { label: "Men", href: "/shop?dept=men", img: "1521572163474-6864f9cf17ab", alt: "Man in white crew-neck t-shirts" },
            { label: "Kids", href: "/shop?dept=kids", img: "1766918780914-e19d9de76d85", alt: "Children's clothes on a rack" },
          ].map((d) => (
            <Link key={d.label} href={d.href} className="group block">
              <div className="relative aspect-[3/4] overflow-hidden bg-stone">
                <Image src={u(d.img, 900)} alt={d.alt} fill sizes="33vw" className="object-cover" />
              </div>
              <span className="mt-3 block font-display text-[1.4rem] leading-none group-hover:text-brand md:text-[2rem]">{d.label}</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
