import type { Metadata } from "next";
import { OrderDetail } from "@/components/shop/account";

export const metadata: Metadata = { title: "Order details", robots: { index: false } };
export default async function OrderPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  return <OrderDetail orderNumber={(await params).orderNumber} />;
}
