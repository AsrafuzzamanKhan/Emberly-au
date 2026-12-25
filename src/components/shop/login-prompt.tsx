"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { CloseIcon, LockIcon } from "@/components/ui/icons";

/**
 * "Please sign in" dialog. Opened by the cart, bag button and wishlist when nobody is signed in.
 * Sends the shopper back to the page they were on after signing in.
 */
export function LoginPrompt({ reason, onClose }: { reason: string | null; onClose: () => void }) {
  return (
    <Suspense>
      <Dialog reason={reason} onClose={onClose} />
    </Suspense>
  );
}

function Dialog({ reason, onClose }: { reason: string | null; onClose: () => void }) {
  const open = reason !== null;
  const path = usePathname();
  const sp = useSearchParams();
  const first = useRef<HTMLAnchorElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);
  const qs = sp.toString();
  const next = encodeURIComponent(path + (qs ? `?${qs}` : ""));

  useEffect(() => {
    if (!open) return;
    back.current = document.activeElement as HTMLElement | null;
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    // everything behind the dialog is out of reach for keyboard and screen readers while it's open
    const behind = [...document.body.children].filter((el) => el instanceof HTMLElement && !el.contains(box.current)) as HTMLElement[];
    behind.forEach((el) => (el.inert = true));
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      behind.forEach((el) => (el.inert = false));
      back.current?.focus();
    };
  }, [open, onClose]);

  // close when the page changes (e.g. after clicking Sign in)
  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  if (!open) return null;
  return createPortal(
    <div ref={box} className="fixed inset-0 z-[90] grid place-items-end sm:place-items-center" role="dialog" aria-modal="true" aria-labelledby="login-prompt-title">
      <div className="prompt-backdrop absolute inset-0 bg-ink/55" onClick={onClose} />
      <div className="prompt-card relative w-full overflow-hidden rounded-t-[4px] bg-white sm:max-w-[420px] sm:rounded-[4px]">
        <div className="relative border-b-2 border-marigold bg-brand px-7 pb-7 pt-8 text-white">
          <button onClick={onClose} aria-label="Close" className="press absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-[3px] hover:bg-white/10">
            <CloseIcon size={18} />
          </button>
          <h2 id="login-prompt-title" className="pr-10 text-[2rem] leading-tight">Please sign in</h2>
          <p className="mt-1.5 text-[15px] text-white/80">{reason}</p>
        </div>
        <div className="space-y-3 px-7 py-6">
          <Link ref={first} href={`/login?next=${next}`} className="press flex h-12 w-full items-center justify-center rounded-[3px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-deep">
            Sign in
          </Link>
          <Link href="/register" className="press flex h-12 w-full items-center justify-center rounded-[3px] border border-line text-[15px] font-semibold hover:border-ink">
            Create an account
          </Link>
          <p className="flex items-center justify-center gap-1.5 pt-1 text-[12px] text-muted">
            <LockIcon size={13} /> Payments are handled by Stripe
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
