import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/shop/auth-forms";
import { store } from "@/lib/config";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };
export const dynamic = "force-dynamic";

export default function AdminLogin() {
  return (
    <div className="admin grid min-h-screen place-items-center bg-stone px-4">
      <div className="w-full max-w-sm border-t-2 border-brand bg-white p-8">
        <p className="mb-6 font-display text-[1.6rem] leading-none">{store.name}</p>
        <h1 className="mb-1 text-2xl font-semibold">Staff sign in</h1>
        <p className="mb-6 text-[14px] text-muted">Two-factor authentication is required.</p>
        <Suspense><LoginForm admin /></Suspense>
        <p className="mt-6 text-center text-[13px] text-muted">Shopping? <Link href="/login" className="underline underline-offset-4">Customer sign in</Link></p>
      </div>
    </div>
  );
}
