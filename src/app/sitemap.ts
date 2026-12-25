import type { MetadataRoute } from "next";
import { getCategories, searchProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const cats = await getCategories();
  const first = await searchProducts({ page: 1 });
  const pages = [first.items];
  for (let p = 2; p <= Math.ceil(first.total / first.pageSize); p++) pages.push((await searchProducts({ page: p })).items);
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    ...cats.map((c) => ({ url: `${base}/shop?category=${c.slug}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...pages.flat().map((p) => ({ url: `${base}/product/${p.slug}`, lastModified: p.createdAt, changeFrequency: "weekly" as const, priority: 0.7 })),
  ];
}
