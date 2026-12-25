"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/client-api";
import { useSession } from "@/components/providers";
import { GoogleIcon } from "@/components/ui/icons";
import type { SessionUser } from "@/lib/types";

const MESSAGES: Record<string, string> = {
  "google-unavailable": "Google sign-in isn't set up yet. Use your email and password.",
  "google-failed": "Google sign-in didn't complete. Try again.",
  "google-no-email": "Your Google account didn't share an email address.",
  "link-required": "An account with that email already exists. Sign in with your password; you can link Google later.",
};

function safeNext(n: string | null) {
  return n && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : null; // no open redirects
}

export const isStaff = (u: SessionUser | null) => !!u && (u.roles.includes("Staff") || u.roles.includes("SuperAdmin"));

/** Where to go after signing in: staff always land in the admin, customers never do. */
export function landingFor(user: SessionUser | null, next: string | null) {
  if (isStaff(user)) return next?.startsWith("/admin") ? next : "/admin";
  if (next && !next.startsWith("/admin")) return next;
  return "/account";
}

export function GoogleButton() {
  return (
    // eslint-disable-next-line @next/next/no-html-link-for-pages -- API route needs a full navigation
    <a href="/api/auth/external/google" className="press flex h-12 w-full items-center justify-center gap-3 rounded-[3px] border border-line bg-white text-[15px] font-medium hover:border-ink">
      <GoogleIcon /> Continue with Google
    </a>
  );
}

function Divider() {
  return (
    <div className="my-6 flex items-center gap-3 text-[13px] text-muted">
      <span className="h-px flex-1 bg-line" /> or use email <span className="h-px flex-1 bg-line" />
    </div>
  );
}

export function LoginForm({ admin = false }: { admin?: boolean }) {
  const router = useRouter();
  const sp = useSearchParams();
  const { refresh, user, loading } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"password" | "2fa" | "setup">("password");
  const [setup, setSetup] = useState<{ sharedKey: string; authenticatorUri: string } | null>(null);
  const [error, setError] = useState<string | undefined>(MESSAGES[sp.get("error") ?? ""]);
  const confirmed = sp.get("confirmed");
  const [busy, setBusy] = useState(false);
  const next = safeNext(sp.get("next"));

  // already signed in: go straight to the right place (a customer on the admin sign-in stays, to switch account)
  useEffect(() => {
    if (loading || !user || busy) return;
    if (admin && !isStaff(user)) return;
    router.replace(landingFor(user, next));
  }, [loading, user, busy, admin, next, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      if (step === "password") {
        const r = await apiFetch<{ requiresTwoFactor?: boolean; requiresTwoFactorSetup?: boolean; sharedKey?: string; authenticatorUri?: string; user: SessionUser | null }>("/auth/login", { method: "POST", json: { email, password, portal: admin ? "admin" : "shop" } });
        if (r.requiresTwoFactorSetup) {
          setSetup({ sharedKey: r.sharedKey!, authenticatorUri: r.authenticatorUri! });
          setStep("setup");
          setBusy(false);
          return;
        }
        if (r.requiresTwoFactor) {
          setStep("2fa");
          setBusy(false);
          return;
        }
      } else if (step === "setup") {
        await apiFetch("/auth/2fa/enable", { method: "POST", json: { code } });
      } else {
        await apiFetch("/auth/login-2fa", { method: "POST", json: { code } });
      }
      const me = await refresh();
      if (admin && !isStaff(me)) {
        // the API refuses customers on the admin portal; this is a second line for older sessions
        setError("This account doesn't have admin access. Sign in on the shop instead.");
        setStep("password");
        setBusy(false);
        return;
      }
      router.replace(landingFor(me, next));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't sign you in. Try again.");
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {admin && user && !isStaff(user) && step === "password" && (
        <p className="rounded-[3px] bg-marigold-soft p-3 text-[14px] text-ink-2">You&apos;re signed in as {user.email}, a customer account. Sign in with a staff account to use the admin.</p>
      )}
      {step === "password" ? (
        <>
          {!admin && (<><GoogleButton /><Divider /></>)}
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="password" className="label">Password</label>
              <Link href="/forgot-password" className="text-[13px] underline underline-offset-4">Forgot password?</Link>
            </div>
            <input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="field" />
          </div>
        </>
      ) : step === "setup" && setup ? (
        <div className="space-y-3 text-[14px]">
          <p className="text-ink-2">Staff accounts need two-factor sign in. Add this account to an authenticator app (Microsoft Authenticator, Google Authenticator, 1Password), then enter the 6-digit code it shows.</p>
          <p className="rounded-[3px] bg-stone p-3">
            Setup key: <code className="break-all font-mono font-semibold">{setup.sharedKey.match(/.{1,4}/g)?.join(" ")}</code>
          </p>
          <a href={setup.authenticatorUri} className="inline-block text-brand underline underline-offset-4">Open in authenticator app (on this device)</a>
          <label htmlFor="code" className="label">Code from the app</label>
          <input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required value={code} onChange={(e) => setCode(e.target.value)} className="field text-center text-xl tracking-[0.4em]" />
        </div>
      ) : (
        <div>
          <p className="mb-4 text-[15px] text-ink-2">Enter the 6-digit code from your authenticator app.</p>
          <label htmlFor="code" className="label">Authentication code</label>
          <input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} autoFocus required value={code} onChange={(e) => setCode(e.target.value)} className="field text-center text-xl tracking-[0.4em]" />
        </div>
      )}
      {confirmed === "1" && step === "password" && <p className="rounded-[3px] bg-ok-soft p-3 text-[14px] text-ok">Email confirmed. You can sign in now.</p>}
      {confirmed === "0" && <p className="rounded-[3px] bg-bad-soft p-3 text-[14px] text-bad">That confirmation link didn't work. It may have expired.</p>}
      {error && <p role="alert" className="rounded-[3px] bg-bad-soft p-3 text-[14px] text-bad">{error}</p>}
      <button disabled={busy} className="press h-12 w-full rounded-[3px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-deep disabled:opacity-60">
        {busy ? "Signing in…" : step === "2fa" ? "Verify and sign in" : step === "setup" ? "Turn on two-factor and sign in" : "Sign in"}
      </button>
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const { refresh } = useSession();
  const [f, setF] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [marketing, setMarketing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setError(undefined);
    try {
      const r = await apiFetch<{ emailConfirmationRequired: boolean }>("/auth/register", { method: "POST", json: { ...f, marketingOptIn: marketing } });
      if (r.emailConfirmationRequired) setDone(true);
      else {
        await refresh();
        router.push("/account");
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.errors ?? {});
        setError(err.message);
      }
    } finally {
      setBusy(false);
    }
  };

  if (done) return <p className="rounded-[4px] bg-ok-soft p-5 text-[15px] text-ok">Check your inbox. We've sent a link to confirm {f.email}. Once confirmed you can sign in.</p>;

  const fe = (k: string) => errors[k]?.[0] ?? errors[k.charAt(0).toUpperCase() + k.slice(1)]?.[0];
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <GoogleButton />
      <Divider />
      <div className="grid grid-cols-2 gap-3">
        <div><label htmlFor="fn" className="label">First name</label><input id="fn" required autoComplete="given-name" value={f.firstName} onChange={set("firstName")} className="field" /></div>
        <div><label htmlFor="ln" className="label">Last name</label><input id="ln" required autoComplete="family-name" value={f.lastName} onChange={set("lastName")} className="field" /></div>
      </div>
      <div>
        <label htmlFor="em" className="label">Email</label>
        <input id="em" type="email" required autoComplete="email" value={f.email} onChange={set("email")} className={`field ${fe("email") ? "field-error" : ""}`} />
        {fe("email") && <p className="mt-1.5 text-[13px] text-bad">{fe("email")}</p>}
      </div>
      <div>
        <label htmlFor="pw" className="label">Password</label>
        <input id="pw" type="password" required minLength={15} autoComplete="new-password" value={f.password} onChange={set("password")} aria-describedby="pw-hint" className={`field ${fe("password") ? "field-error" : ""}`} />
        <p id="pw-hint" className={`mt-1.5 text-[13px] ${fe("password") ? "text-bad" : "text-muted"}`}>{fe("password") ?? `At least 15 characters. A short sentence is easy to remember. (${f.password.length}/15)`}</p>
      </div>
      <label className="flex items-start gap-3 text-[14px]">
        <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-0.5 h-4 w-4 accent-brand" />
        <span>Email me about new arrivals and offers. Unsubscribe any time.</span>
      </label>
      {error && !Object.keys(errors).length && <p role="alert" className="rounded-[3px] bg-bad-soft p-3 text-[14px] text-bad">{error}</p>}
      <button disabled={busy} className="press h-12 w-full rounded-[3px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-deep disabled:opacity-60">{busy ? "Creating account…" : "Create account"}</button>
      <p className="text-[13px] text-muted">By creating an account you agree to our <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy policy</Link>.</p>
    </form>
  );
}

export function ResetForm() {
  const sp = useSearchParams();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);
  if (done) return <p className="rounded-[4px] bg-ok-soft p-5 text-[15px] text-ok">Password changed. <Link href="/login" className="underline">Sign in</Link></p>;
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(undefined);
        try {
          await apiFetch("/auth/reset-password", { method: "POST", json: { userId: sp.get("userId"), token: sp.get("token"), password } });
          setDone(true);
          setTimeout(() => router.push("/login"), 2500);
        } catch (x) {
          setError(x instanceof ApiError ? (x.errors?.password?.[0] ?? x.message) : "Couldn't reset your password.");
        }
      }}
    >
      <div>
        <label htmlFor="np" className="label">New password</label>
        <input id="np" type="password" required minLength={15} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="field" />
        <p className="mt-1.5 text-[13px] text-muted">At least 15 characters.</p>
      </div>
      {error && <p role="alert" className="rounded-[3px] bg-bad-soft p-3 text-[14px] text-bad">{error}</p>}
      <button className="press h-12 w-full rounded-[3px] bg-brand font-semibold text-white">Save new password</button>
    </form>
  );
}

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  return sent ? (
    <p className="rounded-[4px] bg-ok-soft p-5 text-[15px] text-ok">If an account exists for {email}, we've sent a reset link. It expires in 1 hour.</p>
  ) : (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        await apiFetch("/auth/forgot-password", { method: "POST", json: { email } }).catch(() => {});
        setSent(true);
      }}
    >
      <div><label htmlFor="fe" className="label">Email</label><input id="fe" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="field" /></div>
      <button className="press h-12 w-full rounded-[3px] bg-brand font-semibold text-white">Send reset link</button>
    </form>
  );
}
