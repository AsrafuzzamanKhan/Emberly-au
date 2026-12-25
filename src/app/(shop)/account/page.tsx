import type { Metadata } from "next";
import { AccountHome } from "@/components/shop/account";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };
export default function AccountPage() {
  return <AccountHome />;
}
