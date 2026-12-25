import type { Metadata } from "next";
import { ForgotForm } from "@/components/shop/auth-forms";

export const metadata: Metadata = { title: "Reset password" };

export default function ForgotPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-[2.2rem]">Reset your password</h1>
      <p className="mb-8 mt-2 text-muted">Enter your email and we'll send you a link to choose a new password.</p>
      <ForgotForm />
    </div>
  );
}
