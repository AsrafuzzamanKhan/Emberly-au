import type { Metadata } from "next";
import Link from "next/link";
import { getCategories, searchProducts } from "@/lib/catalog";
import { filtersToQuery, parseFilters } from "@/lib/catalog-core";
import { ProductGrid } from "@/components/shop/product-card";
import { FilterChips, Filters, SortSelect } from "@/components/shop/filters";

type SP = Promise<Record<string, string | string[] | undefined>>;

function titleFor(f: ReturnType<typeof parseFilters>, catName?: string) {
  if (f.q) return `Results for “${f.q}”`;
  if (catName) return catName;
  if (f.group) return f.group;
  if (f.festive) return "The festive edit";
  if (f.sale) return "Sale";
  if (f.isNew) return "New this week";
  if (f.dept) return { women: "Women", men: "Men", kids: "Kids", unisex: "Unisex" }[f.dept] ?? "Shop";
  return "Shop everything";
}

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const f = parseFilters(await searchParams);
  const cats = await getCategories();
  return { title: titleFor(f, cats.find((c) => c.slug === f.category)?.name) };
}

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const f = parseFilters(await searchParams);
  const [page, cats] = await Promise.all([searchProducts(f), getCategories()]);
  const cat = cats.find((c) => c.slug === f.category);
  const title = titleFor(f, cat?.name);
  const pages = Math.ceil(page.total / page.pageSize);

  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-6">
      <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
        <ol className="flex gap-1.5">
          <li><Link href="/" className="hover:text-ink">Home</Link> /</li>
          <li><Link href="/shop" className="hover:text-ink">Shop</Link>{cat && " /"}</li>
          {cat && <li aria-current="page" className="text-ink">{cat.name}</li>}
        </ol>
      </nav>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-5">
        <div>
          <h1 className="text-[2rem] leading-tight md:text-[2.6rem]">{title}</h1>
          <p className="mt-1 text-[14px] text-muted">{page.total} {page.total === 1 ? "item" : "items"}</p>
        </div>
        <SortSelect value={f.sort ?? "featured"} />
      </div>

      {!f.category && !f.q && (
        <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-4">
          {cats.map((c) => (
            <li key={c.slug}>
              <Link href={`/shop?${filtersToQuery({ ...f, category: c.slug, page: 1, size: undefined })}`} className="press block whitespace-nowrap rounded-[3px] border border-line px-4 py-2 text-[14px] hover:border-ink">
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-[250px_1fr]">
        <Filters filters={f} facets={page.facets} categories={cats} total={page.total} />
        <div>
          <FilterChips filters={f} />
          {page.items.length === 0 ? (
            <div className="rounded-[4px] bg-stone px-6 py-16 text-center">
              <p className="text-xl font-semibold">Nothing matches those filters</p>
              <p className="mt-2 text-muted">Remove a size or colour, or search for something broader.</p>
              <Link href="/shop" className="press mt-6 inline-block rounded-[3px] bg-ink px-6 py-3 text-sm font-medium text-white">Clear all filters</Link>
            </div>
          ) : (
            <ProductGrid products={page.items} />
          )}
          {pages > 1 && (
            <nav aria-label="Pages" className="mt-12 flex justify-center gap-2">
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <Link
                  key={n}
                  href={`/shop?${filtersToQuery({ ...f, page: n })}`}
                  aria-current={n === page.page ? "page" : undefined}
                  className={`grid h-10 w-10 place-items-center rounded-[3px] text-sm ${n === page.page ? "bg-ink text-white" : "border border-line hover:border-ink"}`}
                >
                  {n}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
