import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderConfirmation } from "@/components/checkout/order-confirmation";
import { PrivateRoute } from "@/components/shop/private-route";

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } };

export default function SuccessPage() {
  return (
    <PrivateRoute>
      <Suspense>
        <OrderConfirmation />
      </Suspense>
    </PrivateRoute>
  );
}
