"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useRef, useState } from "react";
import { navLinks, store } from "@/lib/config";
import { formatCents, formatShort } from "@/lib/money";
import { useCart, useSession, useWishlist } from "@/components/providers";
import { BagIcon, ChevronRight, CloseIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from "@/components/ui/icons";

/** Wordmark in the display serif: fashion labels are known by their name, not an icon. */
export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-baseline" aria-label={`${store.name} home`}>
      <span className={`font-display text-[1.7rem] font-semibold leading-none tracking-[-0.02em] lg:text-[2rem] ${light ? "text-white" : "text-ink"}`}>{store.name}</span>
    </Link>
  );
}

interface Suggest {
  products: { slug: string; name: string; image: string; priceCents: number }[];
  categories: { slug: string; name: string }[];
}

function SearchBox({ autoFocus, onDone }: { autoFocus?: boolean; onDone?: () => void }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [data, setData] = useState<Suggest | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const boxRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (q.trim().length < 2) {
      setData(null);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search/suggest?q=${encodeURIComponent(q.trim())}`, { signal: ctrl.signal });
        if (r.ok) {
          setData(await r.json());
          setOpen(true);
          setActive(-1);
        }
      } catch {}
    }, 200);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const items = data?.products ?? [];
  const go = (href: string) => {
    setOpen(false);
    onDone?.();
    router.push(href);
  };

  return (
    <form
      ref={boxRef}
      role="search"
      className="relative w-full"
      onSubmit={(e) => {
        e.preventDefault();
        if (active >= 0 && items[active]) return go(`/product/${items[active].slug}`);
        go(q.trim() ? `/shop?q=${encodeURIComponent(q.trim())}` : "/shop");
      }}
    >
      <label htmlFor={`${listId}-input`} className="sr-only">Search the store</label>
      <input
        id={`${listId}-input`}
        autoFocus={autoFocus}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => data && setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(items.length - 1, a + 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
          if (e.key === "Escape") setOpen(false);
        }}
        role="combobox"
        aria-expanded={open && !!data}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        placeholder="Search sarees, tees…"
        autoComplete="off"
        className="h-10 w-full border-0 border-b border-line bg-transparent pl-7 pr-2 text-[15px] outline-none transition-colors placeholder:text-muted focus:border-ink"
      />
      <button type="submit" aria-label="Search" className="absolute left-0 top-1/2 -translate-y-1/2 text-ink-2 hover:text-ink">
        <SearchIcon size={18} />
      </button>

      {data && (
        <div className="pop absolute inset-x-0 top-[calc(100%+6px)] z-50 min-w-[320px] overflow-hidden border border-ink/15 bg-white" data-open={open} hidden={!open}>
          {data.categories.length > 0 && (
            <div className="flex flex-wrap gap-2 border-b border-line p-3">
              {data.categories.map((c) => (
                <button type="button" key={c.slug} onClick={() => go(`/shop?category=${c.slug}`)} className="press rounded-[3px] bg-stone px-3 py-1.5 text-sm hover:bg-stone-2">
                  {c.name}
                </button>
              ))}
            </div>
          )}
          <ul id={listId} role="listbox" aria-label="Product suggestions">
            {items.length === 0 && <li className="p-4 text-sm text-muted">No products match “{q}”. Try a colour or a category.</li>}
            {items.map((p, i) => (
              <li key={p.slug} id={`${listId}-${i}`} role="option" aria-selected={active === i}>
                <button type="button" onClick={() => go(`/product/${p.slug}`)} className={`flex w-full items-center gap-3 px-3 py-2 text-left ${active === i ? "bg-stone" : "hover:bg-stone"}`}>
                  <span className="relative h-12 w-10 shrink-0 overflow-hidden rounded-[2px] bg-stone-2">
                    <Image src={p.image} alt="" fill sizes="40px" className="object-cover" />
                  </span>
                  <span className="flex-1 text-sm">{p.name}</span>
                  <span className="text-sm font-medium">{formatCents(p.priceCents)}</span>
                </button>
              </li>
            ))}
          </ul>
          <button type="submit" className="block w-full border-t border-line px-4 py-3 text-left text-sm font-medium text-brand hover:bg-stone">
            See all results for “{q}”
          </button>
        </div>
      )}
    </form>
  );
}

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useSession();
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);
  return (
    <div className="lg:hidden" aria-hidden={!open} inert={!open}>
      <div className="sheet-backdrop fixed inset-0 z-[60] bg-black/40" data-open={open} onClick={onClose} style={{ pointerEvents: open ? "auto" : "none" }} />
      <nav aria-label="Main" className="sheet-left fixed inset-y-0 left-0 z-[61] flex w-[86%] max-w-sm flex-col bg-white" data-open={open}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <Logo />
          <button onClick={onClose} className="press -mr-2 rounded-[3px] p-2 hover:bg-stone" aria-label="Close menu">
            <CloseIcon />
          </button>
        </div>
        <ul className="flex-1 overflow-y-auto py-2">
          {navLinks.map((l) => (
            <li key={l.href}>
              <Link href={l.href} onClick={onClose} className="flex items-center justify-between px-5 py-3.5 text-[17px] font-medium hover:bg-stone">
                {l.label}
                <ChevronRight size={18} className="text-muted" />
              </Link>
            </li>
          ))}
        </ul>
        <div className="space-y-1 p-5 text-[15px]">
          <Link href={user ? "/account" : "/login"} onClick={onClose} className="block py-1.5">{user ? `Hi ${user.firstName}, your account` : "Sign in or create account"}</Link>
          <Link href="/wishlist" onClick={onClose} className="block py-1.5">Wishlist</Link>
          <Link href="/shipping" onClick={onClose} className="block py-1.5">Delivery</Link>
          <Link href="/returns" onClick={onClose} className="block py-1.5">Returns</Link>
        </div>
      </nav>
    </div>
  );
}

export function Header() {
  const { count, openDrawer, ready } = useCart();
  const { user } = useSession();
  const wish = useWishlist();
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    // close the mobile menu when the page changes
    setLastPath(pathname);
    setMenu(false);
  }

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[80] focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      <div className="bg-brand px-4 py-2 text-center text-[13px] text-white">
        Free Australia Post delivery over {formatShort(store.freeShippingThresholdCents)}, and {store.changeOfMindReturnDays} days to change your mind
      </div>

      <header className="sticky top-0 z-40 border-b border-line bg-white">
        <div className="mx-auto grid max-w-[1400px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 py-3 lg:py-4">
          <div className="flex items-center">
            <button className="press -ml-2 p-2 lg:hidden" aria-label="Open menu" onClick={() => setMenu(true)}>
              <MenuIcon />
            </button>
            <div className="hidden w-full max-w-[280px] lg:block">
              <Suspense>
                <SearchBox />
              </Suspense>
            </div>
          </div>
          <Logo />
          <div className="flex items-center justify-end gap-0.5 sm:gap-2">
            <Link href={user ? "/account" : "/login"} className="flex items-center gap-2 p-2 text-[14px] hover:text-brand" aria-label={user ? "Your account" : "Sign in"}>
              <UserIcon size={20} />
              <span className="hidden xl:inline">{user ? user.firstName : "Sign in"}</span>
            </Link>
            <Link href="/wishlist" className="relative hidden p-2 hover:text-brand sm:block" aria-label={`Wishlist, ${wish.ids.length} items`}>
              <HeartIcon size={20} />
              {wish.ids.length > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-alta" />}
            </Link>
            <button onClick={openDrawer} className="flex items-center gap-2 p-2 text-[14px] hover:text-brand" aria-label={`Bag, ${count} items`}>
              <BagIcon size={20} />
              <span className="hidden xl:inline">Bag</span>
              {ready && count > 0 && <span className="text-[13px] font-semibold tabular-nums">({count})</span>}
            </button>
          </div>
        </div>
        <div className="px-4 pb-3 lg:hidden">
          <Suspense>
            <SearchBox />
          </Suspense>
        </div>
        <nav aria-label="Departments" className="hidden lg:block">
          <ul className="mx-auto flex max-w-[1400px] justify-center gap-1 px-2 pb-1">
            {navLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={`block px-3 py-2.5 text-[14px] hover:text-brand hover:underline hover:underline-offset-[6px] ${l.label === "Sale" ? "text-alta" : "text-ink-2"}`}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <MobileMenu open={menu} onClose={() => setMenu(false)} />
    </>
  );
}
