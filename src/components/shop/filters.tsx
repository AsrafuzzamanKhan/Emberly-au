"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { Category, ProductFilters, ProductPage } from "@/lib/types";
import { filtersToQuery } from "@/lib/catalog-core";
import { CloseIcon, FilterIcon } from "@/components/ui/icons";

const SORTS = [
  ["featured", "Featured"],
  ["newest", "Newest"],
  ["price-asc", "Price: low to high"],
  ["price-desc", "Price: high to low"],
  ["rating", "Top rated"],
] as const;

function useNav() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return { pending, go: (f: ProductFilters) => start(() => router.push(`/shop?${filtersToQuery({ ...f, page: 1 })}`, { scroll: false })) };
}

export function SortSelect({ value }: { value: string }) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-[14px]">
      <span className="text-muted">Sort by</span>
      <select
        value={value}
        onChange={(e) => {
          const u = new URL(window.location.href);
          if (e.target.value === "featured") u.searchParams.delete("sort");
          else u.searchParams.set("sort", e.target.value);
          u.searchParams.delete("page");
          router.push(`${u.pathname}?${u.searchParams}`, { scroll: false });
        }}
        className="h-10 rounded-[3px] border border-line bg-white pl-4 pr-8 font-medium outline-none focus:border-ink"
      >
        {SORTS.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </label>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-line py-5 first:pt-0">
      <legend className="mb-3 text-[15px] font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

function Panel({ filters, facets, categories, onApplied }: { filters: ProductFilters; facets: ProductPage["facets"]; categories: Category[]; onApplied?: () => void }) {
  const { go, pending } = useNav();
  const [min, setMin] = useState(filters.min?.toString() ?? "");
  const [max, setMax] = useState(filters.max?.toString() ?? "");
  useEffect(() => {
    setMin(filters.min?.toString() ?? "");
    setMax(filters.max?.toString() ?? "");
  }, [filters.min, filters.max]);
  const toggle = (key: "size" | "colour", v: string) => {
    const cur = filters[key] ?? [];
    go({ ...filters, [key]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] });
  };

  return (
    <div className={pending ? "opacity-60 transition-opacity" : ""} aria-busy={pending}>
      <Group title="Department">
        <div className="flex flex-wrap gap-2">
          {[["", "All"], ["women", "Women"], ["men", "Men"], ["kids", "Kids"]].map(([v, l]) => (
            <button
              key={v}
              onClick={() => go({ ...filters, dept: v || undefined })}
              aria-pressed={(filters.dept ?? "") === v}
              className={`press rounded-[3px] border px-3.5 py-1.5 text-[14px] ${(filters.dept ?? "") === v ? "border-ink bg-ink text-white" : "border-line hover:border-ink"}`}
            >
              {l}
            </button>
          ))}
        </div>
      </Group>
      <Group title="Category">
        <ul className="space-y-1.5 text-[14px]">
          <li>
            <button onClick={() => go({ ...filters, category: undefined, group: undefined, size: undefined })} className={!filters.category ? "font-semibold text-brand" : "hover:text-brand"}>All categories</button>
          </li>
          {categories.map((c) => (
            <li key={c.slug}>
              <button onClick={() => go({ ...filters, category: c.slug, group: undefined, size: undefined })} className={filters.category === c.slug ? "font-semibold text-brand" : "hover:text-brand"}>
                {c.name}
              </button>
            </li>
          ))}
        </ul>
      </Group>
      {facets.sizes.length > 0 && (
        <Group title="Size">
          <div className="flex flex-wrap gap-2">
            {facets.sizes.map((s) => {
              const on = filters.size?.includes(s);
              return (
                <button key={s} onClick={() => toggle("size", s)} aria-pressed={!!on} className={`press min-w-11 rounded-[3px] border px-2.5 py-2 text-[13px] ${on ? "border-ink bg-ink text-white" : "border-line hover:border-ink"}`}>
                  {s}
                </button>
              );
            })}
          </div>
        </Group>
      )}
      <Group title="Colour">
        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
          {facets.colours.map((c) => {
            const on = filters.colour?.includes(c.name);
            return (
              <label key={c.name} className="flex cursor-pointer items-center gap-2 text-[14px]">
                <input type="checkbox" className="sr-only" checked={!!on} onChange={() => toggle("colour", c.name)} />
                <span data-selected={on} className="picker-ring h-5 w-5 shrink-0 rounded-full border border-black/15" style={{ background: c.hex }} />
                <span className={on ? "font-semibold" : ""}>{c.name}</span>
              </label>
            );
          })}
        </div>
      </Group>
      <Group title="Price">
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            go({ ...filters, min: min ? Number(min) : undefined, max: max ? Number(max) : undefined });
            onApplied?.();
          }}
        >
          <label className="sr-only" htmlFor="pmin">Minimum price</label>
          <input id="pmin" inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} placeholder={`$${facets.priceMin}`} className="h-10 w-full rounded-[3px] border border-line px-3 text-[14px] outline-none focus:border-ink" />
          <span className="text-muted">to</span>
          <label className="sr-only" htmlFor="pmax">Maximum price</label>
          <input id="pmax" inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} placeholder={`$${facets.priceMax}`} className="h-10 w-full rounded-[3px] border border-line px-3 text-[14px] outline-none focus:border-ink" />
          <button className="press h-10 rounded-[3px] bg-ink px-3 text-[13px] font-medium text-white">Go</button>
        </form>
      </Group>
      <Group title="Show only">
        <div className="space-y-2 text-[14px]">
          {([["sale", "On sale"], ["isNew", "New in"], ["festive", "Festive edit"]] as const).map(([k, l]) => (
            <label key={k} className="flex items-center gap-2.5">
              <input type="checkbox" checked={!!filters[k]} onChange={(e) => go({ ...filters, [k]: e.target.checked })} className="h-4 w-4 accent-brand" />
              {l}
            </label>
          ))}
        </div>
      </Group>
    </div>
  );
}

export function Filters(props: { filters: ProductFilters; facets: ProductPage["facets"]; categories: Category[]; total: number }) {
  const [open, setOpen] = useState(false);
  const { go } = useNav();
  const f = props.filters;
  const chips: { label: string; next: ProductFilters }[] = [
    ...(f.size ?? []).map((s) => ({ label: `Size ${s}`, next: { ...f, size: f.size!.filter((x) => x !== s) } })),
    ...(f.colour ?? []).map((c) => ({ label: c, next: { ...f, colour: f.colour!.filter((x) => x !== c) } })),
    ...(f.min != null || f.max != null ? [{ label: `$${f.min ?? 0}–$${f.max ?? "any"}`, next: { ...f, min: undefined, max: undefined } }] : []),
  ];
  const activeCount = chips.length + (f.dept ? 1 : 0) + (f.category ? 1 : 0);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <>
      <aside className="hidden lg:block">
        <div className="sticky top-40 max-h-[calc(100vh-11rem)] overflow-y-auto pr-2">
          <Panel {...props} />
        </div>
      </aside>

      <div className="lg:hidden">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setOpen(true)} className="press flex h-10 items-center gap-2 rounded-[3px] border border-ink px-4 text-[14px] font-medium">
          <FilterIcon size={18} /> Filter {activeCount > 0 && `(${activeCount})`}
        </button>
        {chips.map((c) => (
          <button key={c.label} onClick={() => go(c.next)} className="press flex h-10 items-center gap-1.5 rounded-[3px] bg-stone px-3.5 text-[13px]">
            {c.label} <CloseIcon size={14} />
          </button>
        ))}
      </div>
      <div aria-hidden={!open} inert={!open}>
        <div className="sheet-backdrop fixed inset-0 z-[60] bg-black/40" data-open={open} onClick={() => setOpen(false)} style={{ pointerEvents: open ? "auto" : "none" }} />
        <div role="dialog" aria-modal="true" aria-label="Filters" className="sheet-bottom fixed inset-x-0 bottom-0 z-[61] flex max-h-[85vh] flex-col rounded-t-[4px] bg-white" data-open={open}>
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-lg">Filter</h2>
            <button onClick={() => setOpen(false)} className="press -mr-2 rounded-[3px] p-2" aria-label="Close filters"><CloseIcon /></button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5">
            <Panel {...props} onApplied={() => setOpen(false)} />
          </div>
          <div className="border-t border-line p-4">
            <button onClick={() => setOpen(false)} className="press w-full rounded-[3px] bg-ink py-3.5 text-[15px] font-semibold text-white">
              Show {props.total} {props.total === 1 ? "item" : "items"}
            </button>
          </div>
        </div>
      </div>
      </div>
    </>
  );
}

/** Active filter chips shown above the grid on desktop. */
export function FilterChips({ filters: f }: { filters: ProductFilters }) {
  const { go } = useNav();
  const chips: { label: string; next: ProductFilters }[] = [
    ...(f.size ?? []).map((s) => ({ label: `Size ${s}`, next: { ...f, size: f.size!.filter((x) => x !== s) } })),
    ...(f.colour ?? []).map((c) => ({ label: c, next: { ...f, colour: f.colour!.filter((x) => x !== c) } })),
    ...(f.min != null || f.max != null ? [{ label: `$${f.min ?? 0}–$${f.max ?? "any"}`, next: { ...f, min: undefined, max: undefined } }] : []),
  ];
  if (!chips.length) return null;
  return (
    <div className="mb-5 hidden flex-wrap items-center gap-2 lg:flex">
      {chips.map((c) => (
        <button key={c.label} onClick={() => go(c.next)} className="press flex h-8 items-center gap-1.5 rounded-[3px] bg-stone px-3 text-[13px] hover:bg-stone-2">
          {c.label} <CloseIcon size={14} />
        </button>
      ))}
      <button onClick={() => go({ q: f.q, category: f.category, dept: f.dept, sort: f.sort })} className="text-[13px] underline underline-offset-4">Clear filters</button>
    </div>
  );
}
