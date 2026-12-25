import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/shop/auth-forms";
import { AuthShell } from "@/components/shop/auth-shell";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome back"
      sub="Sign in to shop, check out and track your orders."
      footer={
        <>
          <p>New here? <Link href="/register" className="font-semibold text-brand underline underline-offset-4">Create an account</Link></p>
          <p className="mt-3 text-[13px] text-muted">Staff? <Link href="/admin/login" className="underline underline-offset-4">Admin sign in</Link></p>
        </>
      }
    >
      <Suspense><LoginForm /></Suspense>
    </AuthShell>
  );
}
