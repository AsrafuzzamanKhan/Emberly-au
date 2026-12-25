import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetForm } from "@/components/shop/auth-forms";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default function ResetPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="mb-8 text-[2.2rem]">Choose a new password</h1>
      <Suspense><ResetForm /></Suspense>
    </div>
  );
}
