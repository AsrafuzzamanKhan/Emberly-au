import type { ProductFilters } from "./types";

export function parseFilters(sp: Record<string, string | string[] | undefined>): ProductFilters {
  const one = (k: string) => (Array.isArray(sp[k]) ? (sp[k] as string[])[0] : (sp[k] as string | undefined));
  const many = (k: string) => {
    const v = sp[k];
    if (!v) return undefined;
    return (Array.isArray(v) ? v : v.split(",")).filter(Boolean);
  };
  const num = (k: string) => (one(k) && !isNaN(Number(one(k))) ? Number(one(k)) : undefined);
  return {
    q: one("q")?.slice(0, 100),
    dept: one("dept"),
    category: one("category"),
    group: one("group"),
    size: many("size"),
    colour: many("colour"),
    min: num("min"),
    max: num("max"),
    sort: (one("sort") as ProductFilters["sort"]) ?? "featured",
    festive: one("festive") === "1",
    sale: one("sale") === "1",
    isNew: one("new") === "1",
    page: num("page"),
  };
}

export function filtersToQuery(f: ProductFilters): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.dept) p.set("dept", f.dept);
  if (f.category) p.set("category", f.category);
  if (f.group) p.set("group", f.group);
  if (f.size?.length) p.set("size", f.size.join(","));
  if (f.colour?.length) p.set("colour", f.colour.join(","));
  if (f.min != null) p.set("min", String(f.min));
  if (f.max != null) p.set("max", String(f.max));
  if (f.sort && f.sort !== "featured") p.set("sort", f.sort);
  if (f.festive) p.set("festive", "1");
  if (f.sale) p.set("sale", "1");
  if (f.isNew) p.set("new", "1");
  if (f.page && f.page > 1) p.set("page", String(f.page));
  return p.toString();
}
