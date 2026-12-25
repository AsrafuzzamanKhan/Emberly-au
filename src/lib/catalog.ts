import "server-only";
import { apiUrl } from "./config";
import { filtersToQuery } from "./catalog-core";
import type { Category, Product, ProductFilters, ProductPage } from "./types";

async function api<T>(path: string): Promise<T> {
  const res = await fetch(`${apiUrl()}${path}`, { next: { revalidate: 60 } });
  if (!res.ok) throw new Error(`API ${path} failed: ${res.status}`);
  return res.json() as Promise<T>;
}

export async function getCategories(): Promise<Category[]> {
  return api<Category[]>("/api/categories");
}

export async function searchProducts(f: ProductFilters): Promise<ProductPage> {
  return api<ProductPage>(`/api/products?${filtersToQuery(f)}`);
}

export async function getProduct(slug: string): Promise<Product | null> {
  const res = await fetch(`${apiUrl()}/api/products/${encodeURIComponent(slug)}`, { next: { revalidate: 60 } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API product failed: ${res.status}`);
  return res.json();
}

export async function getRelated(p: Product, take = 8): Promise<Product[]> {
  const page = await searchProducts({ category: p.categorySlug, sort: "featured" });
  const more = page.items.filter((x) => x.id !== p.id);
  if (more.length >= 4) return more.slice(0, take);
  const extra = await searchProducts({ dept: p.department === "unisex" ? undefined : p.department });
  return [...more, ...extra.items.filter((x) => x.id !== p.id && !more.includes(x))].slice(0, take);
}
