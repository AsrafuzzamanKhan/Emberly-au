"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { CartLine, SessionUser } from "@/lib/types";
import { apiFetch } from "@/lib/client-api";
import { LoginPrompt } from "@/components/shop/login-prompt";

// ---------------- Cart ----------------
interface CartCtx {
  lines: CartLine[];
  count: number;
  subtotalCents: number;
  ready: boolean;
  /** Returns false (and asks the shopper to sign in) when nobody is signed in. */
  add: (line: CartLine) => boolean;
  setQty: (variantId: number, qty: number) => void;
  remove: (variantId: number) => void;
  sync: (variantId: number, priceCents: number, stock: number) => void;
  clear: () => void;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
}
const Cart = createContext<CartCtx | null>(null);
const CART_KEY = "store.cart.v1";

// ---------------- Toast ----------------
interface ToastMsg { id: number; text: string; action?: { label: string; onClick: () => void } }
const Toast = createContext<{ show: (text: string, action?: ToastMsg["action"]) => void } | null>(null);

// ---------------- Wishlist ----------------
const Wish = createContext<{ ids: number[]; toggle: (id: number) => boolean | null; has: (id: number) => boolean } | null>(null);
const WISH_KEY = "store.wishlist.v1";

// ---------------- Session ----------------
interface SessionCtx {
  user: SessionUser | null;
  loading: boolean;
  /** Re-reads the session from the server and returns the signed-in user (or null). */
  refresh: () => Promise<SessionUser | null>;
  signOut: () => Promise<void>;
  /** True when signed in; otherwise opens the "please sign in" dialog and returns false. */
  requireLogin: (reason?: string) => boolean;
}
const Session = createContext<SessionCtx | null>(null);

export function Providers({ children }: { children: React.ReactNode }) {
  // session
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [prompt, setPrompt] = useState<string | null>(null);
  const requireLogin = useCallback((reason?: string) => {
    if (user) return true;
    setPrompt(reason ?? "Sign in to add items to your bag and check out.");
    return false;
  }, [user]);

  // cart
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (raw) setLines(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(CART_KEY, JSON.stringify(lines));
  }, [lines, ready]);

  const add = useCallback((line: CartLine) => {
    if (!requireLogin()) return false;
    setLines((prev) => {
      const existing = prev.find((l) => l.variantId === line.variantId);
      if (existing) return prev.map((l) => (l.variantId === line.variantId ? { ...l, quantity: Math.min(l.maxQty, l.quantity + line.quantity) } : l));
      return [...prev, line];
    });
    return true;
  }, [requireLogin]);
  const setQty = useCallback((variantId: number, qty: number) => {
    setLines((prev) => prev.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.max(1, Math.min(l.maxQty, qty)) } : l)));
  }, []);
  const remove = useCallback((variantId: number) => setLines((prev) => prev.filter((l) => l.variantId !== variantId)), []);
  const clear = useCallback(() => setLines([]), []);
  const sync = useCallback((variantId: number, priceCents: number, stock: number) => {
    setLines((prev) => prev.map((l) => (l.variantId === variantId ? { ...l, priceCents, maxQty: Math.min(10, stock), quantity: Math.max(1, Math.min(l.quantity, stock)) } : l)));
  }, []);

  const cart = useMemo<CartCtx>(
    () => ({
      lines,
      ready,
      count: lines.reduce((a, l) => a + l.quantity, 0),
      subtotalCents: lines.reduce((a, l) => a + l.priceCents * l.quantity, 0),
      add,
      setQty,
      remove,
      sync,
      clear,
      drawerOpen,
      openDrawer: () => { if (requireLogin("Sign in to see your bag and check out.")) setDrawerOpen(true); },
      closeDrawer: () => setDrawerOpen(false),
    }),
    [lines, ready, add, setQty, remove, sync, clear, drawerOpen, requireLogin],
  );

  // toast
  const [toast, setToast] = useState<ToastMsg | null>(null);
  const [toastVisible, setToastVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((text: string, action?: ToastMsg["action"]) => {
    clearTimeout(timer.current);
    setToast({ id: Date.now(), text, action });
    requestAnimationFrame(() => setToastVisible(true));
    timer.current = setTimeout(() => setToastVisible(false), 3200);
  }, []);

  // wishlist
  const [wish, setWish] = useState<number[]>([]);
  useEffect(() => {
    try {
      setWish(JSON.parse(localStorage.getItem(WISH_KEY) ?? "[]"));
    } catch {}
  }, []);
  const wishCtx = useMemo(
    () => ({
      ids: wish,
      has: (id: number) => wish.includes(id),
      toggle: (id: number) => {
        if (!requireLogin("Sign in to save items to your wishlist.")) return null;
        const on = !wish.includes(id);
        const next = on ? [...wish, id] : wish.filter((x) => x !== id);
        setWish(next);
        localStorage.setItem(WISH_KEY, JSON.stringify(next));
        return on;
      },
    }),
    [wish, requireLogin],
  );

  const refresh = useCallback(async () => {
    try {
      const r = await apiFetch<{ user: SessionUser | null }>("/auth/me");
      setUser(r.user);
      return r.user;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);
  const signOut = useCallback(async () => {
    await apiFetch("/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null);
    // the bag and wishlist belong to the person who was signed in on this device
    setLines([]);
    setWish([]);
    localStorage.removeItem(WISH_KEY);
    setDrawerOpen(false);
  }, []);
  const sessionCtx = useMemo<SessionCtx>(() => ({ user, loading, refresh, signOut, requireLogin }), [user, loading, refresh, signOut, requireLogin]);

  return (
    <Session.Provider value={sessionCtx}>
      <Wish.Provider value={wishCtx}>
        <Cart.Provider value={cart}>
          <Toast.Provider value={{ show }}>
            {children}
            <LoginPrompt reason={prompt} onClose={() => setPrompt(null)} />
            <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-[70] flex justify-center px-4">
              {toast && (
                <div
                  key={toast.id}
                  className="toast pointer-events-auto flex items-center gap-4 rounded-[3px] bg-ink py-3 pl-5 pr-3 text-sm text-white shadow-lg"
                  data-visible={toastVisible}
                >
                  <svg aria-hidden width="18" height="18" viewBox="0 0 20 20" className="shrink-0 text-marigold">
                    <path fill="currentColor" d="M8.3 13.6 4.7 10l-1.4 1.4 5 5 9-9-1.4-1.4z" />
                  </svg>
                  <span>{toast.text}</span>
                  {toast.action && (
                    <button
                      className="press rounded-[2px] bg-white/10 px-3 py-1.5 font-medium hover:bg-white/20"
                      onClick={() => {
                        toast.action!.onClick();
                        setToastVisible(false);
                      }}
                    >
                      {toast.action.label}
                    </button>
                  )}
                </div>
              )}
            </div>
          </Toast.Provider>
        </Cart.Provider>
      </Wish.Provider>
    </Session.Provider>
  );
}

export const useCart = () => useContext(Cart)!;
export const useToast = () => useContext(Toast)!;
export const useWishlist = () => useContext(Wish)!;
export const useSession = () => useContext(Session)!;
