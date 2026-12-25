import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories, getProduct, getRelated } from "@/lib/catalog";
import { ProductDetail } from "@/components/shop/product-detail";
import { ProductCard } from "@/components/shop/product-card";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return { title: "Product not found" };
  return { title: p.name, description: p.description.slice(0, 155), openGraph: { images: [p.images[0]] } };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();
  const [related, cats] = await Promise.all([getRelated(product), getCategories()]);
  const cat = cats.find((c) => c.id === product.categoryId);
  const prices = product.variants.map((v) => v.priceCents);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.images,
    description: product.description,
    sku: product.variants[0]?.sku,
    brand: { "@type": "Brand", name: product.brand },
    aggregateRating: product.reviewCount ? { "@type": "AggregateRating", ratingValue: product.rating, reviewCount: product.reviewCount } : undefined,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "AUD",
      lowPrice: (Math.min(...prices) / 100).toFixed(2),
      highPrice: (Math.max(...prices) / 100).toFixed(2),
      availability: product.variants.some((v) => v.stock > 0) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-5">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="mb-5 text-[13px] text-muted">
        <ol className="flex flex-wrap gap-1.5">
          <li><Link href="/" className="hover:text-ink">Home</Link> /</li>
          {cat && <li><Link href={`/shop?category=${cat.slug}`} className="hover:text-ink">{cat.name}</Link> /</li>}
          <li aria-current="page" className="text-ink">{product.name}</li>
        </ol>
      </nav>
      <ProductDetail product={product} categoryName={cat?.name ?? ""} />
      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-5 text-[1.6rem] md:text-[2rem]">You might also like</h2>
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:px-0">
            {related.slice(0, 8).map((p) => (
              <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] md:w-auto"><ProductCard product={p} /></div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
