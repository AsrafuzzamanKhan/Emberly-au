"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSession, useToast } from "@/components/providers";
import { store } from "@/lib/config";
import { CloseIcon, MenuIcon } from "@/components/ui/icons";
import { BrandMark } from "@/components/ui/brand-mark";

type Role = "Staff" | "SuperAdmin";
const NAV: { href: string; label: string; roles: Role[] }[] = [
  { href: "/admin", label: "Orders", roles: ["Staff", "SuperAdmin"] },
  { href: "/admin/products", label: "Products", roles: ["SuperAdmin"] },
  { href: "/admin/categories", label: "Categories", roles: ["SuperAdmin"] },
  { href: "/admin/suppliers", label: "Suppliers and imports", roles: ["SuperAdmin"] },
  { href: "/admin/discounts", label: "Discount codes", roles: ["SuperAdmin"] },
  { href: "/admin/users", label: "Users and roles", roles: ["SuperAdmin"] },
  { href: "/admin/audit", label: "Audit log", roles: ["SuperAdmin"] },
];

/** Live new-order alert over SignalR (/hubs/admin); falls back to polling if the hub can't be reached. */
function useNewOrderAlerts(enabled: boolean) {
  const { show } = useToast();
  const router = useRouter();
  const lastCount = useRef<number | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let conn: import("@microsoft/signalr").HubConnection | null = null;
    (async () => {
      try {
        const signalR = await import("@microsoft/signalr");
        conn = new signalR.HubConnectionBuilder()
          .withUrl("/hubs/admin", { transport: signalR.HttpTransportType.ServerSentEvents | signalR.HttpTransportType.LongPolling })
          .withAutomaticReconnect()
          .configureLogging(signalR.LogLevel.None)
          .build();
        conn.on("NewOrder", (o: { orderNumber: string; totalCents: number; customerName: string }) => {
          show(`New order ${o.orderNumber} from ${o.customerName}`, { label: "View", onClick: () => router.refresh() });
          window.dispatchEvent(new CustomEvent("admin:new-order"));
        });
        await conn.start();
      } catch {
        // hub unreachable: poll the order count every 30 s
        const tick = async () => {
          if (stopped) return;
          try {
            const r = await fetch("/api/admin/orders?status=All", { credentials: "same-origin" });
            if (r.ok) {
              const { total } = await r.json();
              if (lastCount.current != null && total > lastCount.current) {
                show("A new order just came in");
                window.dispatchEvent(new CustomEvent("admin:new-order"));
              }
              lastCount.current = total;
            }
          } catch {}
          setTimeout(tick, 30000);
        };
        tick();
      }
    })();
    return () => {
      stopped = true;
      conn?.stop();
    };
  }, [enabled, show, router]);
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, loading, signOut } = useSession();
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const roles = (user?.roles ?? []) as string[];
  const allowed = roles.includes("Staff") || roles.includes("SuperAdmin");
  useNewOrderAlerts(allowed);

  useEffect(() => {
    if (!loading && !allowed) router.replace(`/admin/login?next=${encodeURIComponent(path)}`);
  }, [loading, allowed, router, path]);
  useEffect(() => setOpen(false), [path]);

  if (!allowed) return <div className="grid min-h-screen place-items-center text-muted">Checking access…</div>;
  const nav = NAV.filter((n) => n.roles.some((r) => roles.includes(r)));

  const Side = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <BrandMark />
        <span className="font-display text-[17px] font-bold text-white">{store.shortName} admin</span>
      </div>
      <nav aria-label="Admin" className="flex-1 px-3">
        <ul className="space-y-0.5">
          {nav.map((n) => {
            const active = n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
            return (
              <li key={n.href}>
                <Link href={n.href} aria-current={active ? "page" : undefined} className={`block rounded-[3px] px-3 py-2.5 text-[14px] font-medium ${active ? "bg-white/12 text-white" : "text-white/70 hover:bg-white/6 hover:text-white"}`}>
                  {n.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="border-t border-white/10 p-4 text-[13px] text-white/70">
        <p className="truncate text-white">{user!.email}</p>
        <p>{roles.filter((r) => r !== "Customer").join(", ")}, 2FA on</p>
        <div className="mt-3 flex gap-3">
          <Link href="/" className="underline underline-offset-4 hover:text-white">View store</Link>
          <button onClick={async () => { await signOut(); router.push("/admin/login"); }} className="underline underline-offset-4 hover:text-white">Sign out</button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-stone">
      <aside className="fixed inset-y-0 left-0 hidden w-60 bg-brand-deep lg:block">{Side}</aside>
      <div className="sticky top-0 z-30 flex items-center gap-3 bg-brand-deep px-4 py-3 text-white lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open admin menu" className="press -ml-1 rounded-[3px] p-1.5"><MenuIcon /></button>
        <span className="font-display font-bold">{store.shortName} admin</span>
      </div>
      <div className="lg:hidden" aria-hidden={!open} inert={!open}>
        <div className="sheet-backdrop fixed inset-0 z-40 bg-black/40" data-open={open} onClick={() => setOpen(false)} style={{ pointerEvents: open ? "auto" : "none" }} />
        <div className="sheet-left fixed inset-y-0 left-0 z-50 w-64 bg-brand-deep" data-open={open}>
          <button onClick={() => setOpen(false)} aria-label="Close admin menu" className="absolute right-3 top-4 rounded-[3px] p-1.5 text-white"><CloseIcon /></button>
          {Side}
        </div>
      </div>
      <main className="lg:pl-60">
        <div className="mx-auto max-w-[1400px] px-4 py-6 lg:px-8 lg:py-8">{children}</div>
      </main>
    </div>
  );
}

// ---------- small shared admin UI ----------
export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[1.75rem] font-semibold leading-tight">{title}</h1>
        {sub && <p className="mt-1 text-[14px] text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-[4px] border border-line bg-white ${className}`}>{children}</section>;
}

export const btn = {
  primary: "press inline-flex h-10 items-center justify-center rounded-lg bg-brand px-4 text-[14px] font-semibold text-white hover:bg-brand-deep disabled:opacity-50",
  dark: "press inline-flex h-10 items-center justify-center rounded-lg bg-ink px-4 text-[14px] font-semibold text-white disabled:opacity-50",
  ghost: "press inline-flex h-10 items-center justify-center rounded-lg border border-line bg-white px-4 text-[14px] font-semibold hover:border-ink disabled:opacity-50",
  danger: "press inline-flex h-10 items-center justify-center rounded-lg border border-bad/40 bg-white px-4 text-[14px] font-semibold text-bad hover:bg-bad-soft disabled:opacity-50",
};

export const th = "px-4 py-3 text-left text-[12px] font-semibold text-muted";
export const td = "px-4 py-3 text-[14px]";
