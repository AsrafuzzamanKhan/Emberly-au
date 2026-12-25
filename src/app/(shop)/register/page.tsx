import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/shop/auth-forms";
import { AuthShell } from "@/components/shop/auth-shell";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your account"
      sub="You'll need an account to add items to your bag, check out and follow your orders."
      footer={<p>Already have an account? <Link href="/login" className="font-semibold text-brand underline underline-offset-4">Sign in</Link></p>}
    >
      <RegisterForm />
    </AuthShell>
  );
}
