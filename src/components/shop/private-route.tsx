"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSession } from "@/components/providers";

/**
 * Client-side guard for customer pages (bag, checkout, wishlist). The proxy already redirects when there is
 * no session cookie at all; this catches expired sessions. The API refuses the data either way.
 */
export function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useSession();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent(path)}`);
  }, [loading, user, router, path]);

  if (!user) {
    return (
      <div className="grid min-h-[50vh] place-items-center" aria-busy="true">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-brand" aria-label="Checking your sign-in" />
      </div>
    );
  }
  return <>{children}</>;
}
