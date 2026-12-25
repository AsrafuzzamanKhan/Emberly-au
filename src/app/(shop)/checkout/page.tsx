import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { PrivateRoute } from "@/components/shop/private-route";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <PrivateRoute>
      <CheckoutForm />
    </PrivateRoute>
  );
}
