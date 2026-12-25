"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch, ApiError } from "@/lib/client-api";

/** Spam Act: unticked opt-in box, consent stored with time and source. */
export function NewsletterForm({ dark = false }: { dark?: boolean }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<{ ok?: boolean; error?: string }>({});
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="mt-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await apiFetch("/newsletter", { method: "POST", json: { email, consent } });
          setState({ ok: true });
        } catch (err) {
          setState({ error: err instanceof ApiError ? err.message : "Couldn't sign you up. Try again." });
        } finally {
          setBusy(false);
        }
      }}
    >
      {state.ok ? (
        <p className={dark ? "text-white" : "text-ink"}>You're on the list. Look out for new arrivals and festive drops.</p>
      ) : (
        <>
          <label htmlFor={`nl-${dark}`} className={`mb-2 block text-[15px] font-medium ${dark ? "text-white" : ""}`}>Get new arrivals by email</label>
          <div className="flex gap-2">
            <input
              id={`nl-${dark}`}
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={`h-11 min-w-0 flex-1 rounded-[3px] px-4 text-[15px] outline-none ${dark ? "border border-white/20 bg-white/5 text-white placeholder:text-white/40 focus:border-white/60" : "border border-line bg-white focus:border-ink"}`}
            />
            <button disabled={busy} className="press h-11 rounded-[3px] bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-60">
              Sign up
            </button>
          </div>
          <label className={`mt-3 flex items-start gap-2.5 text-[13px] leading-snug ${dark ? "text-white/70" : "text-muted"}`}>
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-brand" />
            <span>
              Yes, email me news and offers. Unsubscribe any time. See our <Link href="/privacy" className="underline">privacy policy</Link>.
            </span>
          </label>
          {state.error && <p role="alert" className={`mt-2 text-[13px] ${dark ? "text-red-300" : "text-bad"}`}>{state.error}</p>}
        </>
      )}
    </form>
  );
}
