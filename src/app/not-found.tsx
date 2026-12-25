import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-28 text-center">
      <p className="font-display text-[5rem] font-bold leading-none text-brand">404</p>
      <h1 className="mt-4 text-2xl">We couldn't find that page</h1>
      <p className="mt-2 text-[#776e72]">It may have sold out or moved.</p>
      <Link href="/shop" className="mt-8 inline-block rounded-[3px] bg-[#7a1f3d] px-7 py-3.5 font-semibold text-white">Browse the shop</Link>
    </div>
  );
}
