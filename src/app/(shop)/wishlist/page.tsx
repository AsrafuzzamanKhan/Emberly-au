import type { Metadata } from "next";
import { searchProducts } from "@/lib/catalog";
import { WishlistGrid } from "@/components/shop/wishlist-grid";
import { PrivateRoute } from "@/components/shop/private-route";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default async function WishlistPage() {
  const all = await searchProducts({ page: 1 });
  // small catalogue: send all products, filter on the client by saved ids
  const everything = [all.items];
  for (let p = 2; p <= Math.ceil(all.total / all.pageSize); p++) everything.push((await searchProducts({ page: p })).items);
  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-8">
      <h1 className="mb-6 text-[2rem] md:text-[2.4rem]">Wishlist</h1>
      <PrivateRoute>
        <WishlistGrid products={everything.flat()} />
      </PrivateRoute>
    </div>
  );
}
