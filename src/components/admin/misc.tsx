"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/client-api";
import { formatCents } from "@/lib/money";
import type { Category, Discount, SessionUser, Supplier } from "@/lib/types";
import { useSession, useToast } from "@/components/providers";
import { btn, PageHead, Panel, td, th } from "./shell";

const dt = new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
const errMsg = (e: unknown) => (e instanceof ApiError ? e.message : "That didn't work.");

// ---------------- Categories ----------------
export function CategoriesAdmin() {
  const { show } = useToast();
  const [cats, setCats] = useState<(Category & { productCount: number })[]>([]);
  const [name, setName] = useState("");
  const [group, setGroup] = useState("Clothing");
  const [err, setErr] = useState<string>();
  const load = useCallback(() => apiFetch<typeof cats>("/admin/categories").then(setCats).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);
  return (
    <>
      <PageHead title="Categories" sub="Sizes and colours are set per variant on each product." />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Panel>
          <table className="w-full">
            <thead className="border-b border-line bg-stone/50"><tr><th className={th}>Name</th><th className={th}>Group (menu)</th><th className={th}>Slug</th><th className={`${th} text-right`}>Products</th></tr></thead>
            <tbody className="divide-y divide-line">
              {cats.map((c) => <tr key={c.id}><td className={`${td} font-medium`}>{c.name}</td><td className={td}>{c.group}</td><td className={`${td} text-muted`}>{c.slug}</td><td className={`${td} text-right`}>{c.productCount}</td></tr>)}
            </tbody>
          </table>
        </Panel>
        <Panel className="h-fit p-5">
          <h2 className="mb-3 text-[15px] font-semibold">Add a category</h2>
          <form className="space-y-3" onSubmit={async (e) => {
            e.preventDefault();
            setErr(undefined);
            try { await apiFetch("/admin/categories", { method: "POST", json: { name, group } }); setName(""); show("Category added"); load(); } catch (x) { setErr(errMsg(x)); }
          }}>
            <div><label htmlFor="cn" className="label">Name</label><input id="cn" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Eid collection" /></div>
            <div><label htmlFor="cg" className="label">Menu group</label>
              <select id="cg" className="field" value={group} onChange={(e) => setGroup(e.target.value)}>{["Clothing", "Ethnic wear", "Activewear", "Beauty", "Accessories", "Kids"].map((g) => <option key={g}>{g}</option>)}</select>
            </div>
            {err && <p className="text-[13px] text-bad">{err}</p>}
            <button className={btn.primary}>Add category</button>
          </form>
        </Panel>
      </div>
    </>
  );
}

// ---------------- Users ----------------
type AdminUser = SessionUser & { locked: boolean; createdAt: string; marketingOptIn: boolean; twoFactorEnabled: boolean; orderCount: number };
export function UsersAdmin() {
  const { user: me } = useSession();
  const { show } = useToast();
  const [q, setQ] = useState("");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [err, setErr] = useState<string>();
  const load = useCallback(() => apiFetch<AdminUser[]>(`/admin/users?q=${encodeURIComponent(q)}`).then(setUsers).catch(() => {}), [q]);
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [load]);
  const put = async (u: AdminUser, path: string, body: unknown, msg: string) => {
    setErr(undefined);
    try { await apiFetch(`/admin/users/${u.id}/${path}`, { method: "PUT", json: body }); show(msg); load(); } catch (x) { setErr(errMsg(x)); }
  };
  return (
    <>
      <PageHead title="Users and roles" sub="Staff can view and ship orders only. SuperAdmin can do everything. Both need 2FA." />
      {err && <p role="alert" className="mb-4 rounded-[3px] bg-bad-soft p-3 text-[14px] text-bad">{err}</p>}
      <Panel>
        <div className="border-b border-line p-3"><input aria-label="Search users" className="field h-9 max-w-xs text-[14px]" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead className="border-b border-line bg-stone/50"><tr><th className={th}>User</th><th className={th}>Role</th><th className={th}>Orders</th><th className={th}>Marketing</th><th className={th}>Joined</th><th className={th}>Access</th></tr></thead>
            <tbody className="divide-y divide-line">
              {users.map((u) => {
                const role = u.roles.includes("SuperAdmin") ? "SuperAdmin" : u.roles.includes("Staff") ? "Staff" : "Customer";
                const self = u.id === me?.id;
                return (
                  <tr key={u.id}>
                    <td className={td}><span className="font-medium">{u.firstName} {u.lastName}</span><span className="block text-[12px] text-muted">{u.email}</span></td>
                    <td className={td}>
                      <select aria-label={`Role for ${u.email}`} disabled={self} className="field h-9 w-36 text-[13px]" value={role} onChange={(e) => put(u, "roles", { roles: e.target.value === "Customer" ? ["Customer"] : [e.target.value] }, "Role updated")}>
                        <option>Customer</option><option>Staff</option><option>SuperAdmin</option>
                      </select>
                    </td>
                    <td className={td}>{u.orderCount}</td>
                    <td className={td}>{u.marketingOptIn ? "Opted in" : "No"}</td>
                    <td className={`${td} text-muted`}>{new Date(u.createdAt).toLocaleDateString("en-AU")}</td>
                    <td className={td}>
                      {self ? <span className="text-[13px] text-muted">You</span> : (
                        <button onClick={() => put(u, "lock", { locked: !u.locked }, u.locked ? "Account unlocked" : "Account locked")} className={u.locked ? "text-[13px] font-semibold text-ok" : "text-[13px] font-semibold text-bad"}>
                          {u.locked ? "Unlock" : "Lock"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}

// ---------------- Suppliers & imports ----------------
interface PreviewRow { sku: string; name: string; costCents: number; sellCents: number; stock: number; size: string; colour: string; category: string; action: string; valid: boolean }
const SAMPLE = `sku,name,wholesale price,stock,size,colour,category
MB-POLO-NAV-M,Pique cotton polo,14.50,40,M,Navy,t-shirts
MB-POLO-NAV-L,Pique cotton polo,14.50,35,L,Navy,t-shirts
MB-HOOD-BLK-M,Fleece pullover hoodie,22.00,18,M,Black,t-shirts
MB-JOG-GRY-L,Cuffed track pant,17.80,25,L,Grey marle,pants-and-jeans`;

export function SuppliersAdmin() {
  const { show } = useToast();
  const [sups, setSups] = useState<(Supplier & { productCount: number })[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const [csv, setCsv] = useState("");
  const [preview, setPreview] = useState<PreviewRow[] | null>(null);
  const [err, setErr] = useState<string>();
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => apiFetch<typeof sups>("/admin/suppliers").then(setSups).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);
  const sup = sups.find((s) => s.id === active);

  return (
    <>
      <PageHead title="Suppliers and imports" sub="Imported products always arrive as drafts for you to review and price." />
      <div className="grid gap-4 md:grid-cols-3">
        {sups.map((s) => (
          <Panel key={s.id} className={`p-5 ${active === s.id ? "ring-2 ring-brand" : ""}`}>
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-semibold">{s.name}</h2>
              <span className="rounded bg-stone-2 px-1.5 py-0.5 text-[11px] font-semibold capitalize">{s.type}</span>
            </div>
            <dl className="mt-3 space-y-1 text-[13px]">
              <div className="flex justify-between"><dt className="text-muted">Connection</dt><dd>{s.connector}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Markup</dt><dd>{s.markupPercent}%</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Products</dt><dd>{s.productCount}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Last sync</dt><dd>{s.lastSyncAt ? dt.format(new Date(s.lastSyncAt)) : "Never"}</dd></div>
            </dl>
            <div className="mt-4 flex gap-2">
              {s.connector !== "manual" && <button onClick={() => { setActive(s.id); setPreview(null); setCsv(""); }} className={btn.ghost}>Import CSV</button>}
              {s.connector.includes("api") && (
                <button disabled={busy} onClick={async () => {
                  setBusy(true);
                  try { const r = await apiFetch<{ changed: number }>(`/admin/suppliers/${s.id}/sync`, { method: "POST" }); show(`Stock synced: ${r.changed} changes`); load(); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
                }} className={btn.dark}>Sync stock now</button>
              )}
            </div>
          </Panel>
        ))}
      </div>

      {sup && (
        <Panel className="mt-6 p-5">
          <h2 className="text-[17px] font-semibold">Import from {sup.name}</h2>
          <p className="mt-1 text-[14px] text-muted">Paste the supplier's CSV or choose the file. We match columns named SKU, name, price, stock, size, colour and category, then add {sup.markupPercent}% markup and round to .95.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <label className={`${btn.ghost} cursor-pointer`}>
              Choose CSV file
              <input type="file" accept=".csv,text/csv" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setCsv(await f.text()); }} />
            </label>
            <button onClick={() => setCsv(SAMPLE)} className={btn.ghost}>Use sample file</button>
          </div>
          <textarea aria-label="CSV contents" rows={6} className="field mt-3 h-auto py-3 font-mono text-[12px]" value={csv} onChange={(e) => setCsv(e.target.value)} placeholder="sku,name,price,stock,…" />
          {err && <p className="mt-2 text-[13px] text-bad">{err}</p>}
          <div className="mt-3 flex gap-2">
            <button disabled={!csv || busy} onClick={async () => {
              setErr(undefined);
              try { setPreview((await apiFetch<{ rows: PreviewRow[] }>(`/admin/suppliers/${sup.id}/imports/preview`, { method: "POST", json: { csv } })).rows); } catch (x) { setErr(errMsg(x)); }
            }} className={btn.dark}>Preview import</button>
            {preview && (
              <button disabled={busy} onClick={async () => {
                setBusy(true);
                try { const r = await apiFetch<{ created: number; updated: number }>(`/admin/suppliers/${sup.id}/imports/commit`, { method: "POST" }); show(`${r.created} drafts created, ${r.updated} stock levels updated`); setPreview(null); setCsv(""); load(); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
              }} className={btn.primary}>Import {preview.filter((r) => r.valid).length} rows</button>
            )}
          </div>
          {preview && (
            <div className="mt-5 overflow-x-auto rounded-[3px] border border-line">
              <table className="w-full min-w-[760px]">
                <thead className="border-b border-line bg-stone/50"><tr><th className={th}>SKU</th><th className={th}>Name</th><th className={th}>Colour / size</th><th className={`${th} text-right`}>Cost</th><th className={`${th} text-right`}>Sell</th><th className={th}>Stock</th><th className={th}>Action</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {preview.map((r) => (
                    <tr key={r.sku} className={r.valid ? "" : "bg-bad-soft"}>
                      <td className={`${td} font-mono text-[12px]`}>{r.sku}</td><td className={td}>{r.name}</td><td className={td}>{r.colour} / {r.size}</td>
                      <td className={`${td} text-right`}>{formatCents(r.costCents)}</td><td className={`${td} text-right font-semibold`}>{formatCents(r.sellCents)}</td>
                      <td className={td}>{r.stock}</td><td className={td}>{r.valid ? r.action : "invalid price"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}
    </>
  );
}

// ---------------- Discounts ----------------
export function DiscountsAdmin() {
  const { show } = useToast();
  const [items, setItems] = useState<Discount[]>([]);
  const [f, setF] = useState({ code: "", type: "percent", value: "10", min: "0", expiresAt: "" });
  const [err, setErr] = useState<string>();
  const load = useCallback(() => apiFetch<Discount[]>("/admin/discounts").then(setItems).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);
  return (
    <>
      <PageHead title="Discount codes" />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Panel>
          <table className="w-full">
            <thead className="border-b border-line bg-stone/50"><tr><th className={th}>Code</th><th className={th}>Discount</th><th className={th}>Min spend</th><th className={th}>Expires</th><th className={th}>Used</th><th className={th}>Active</th></tr></thead>
            <tbody className="divide-y divide-line">
              {items.map((d) => (
                <tr key={d.id}>
                  <td className={`${td} font-mono font-semibold`}>{d.code}</td>
                  <td className={td}>{d.type === "percent" ? `${d.value}% off` : d.type === "fixed" ? `${formatCents(d.value)} off` : "Free delivery"}</td>
                  <td className={td}>{d.minSubtotalCents ? formatCents(d.minSubtotalCents) : "–"}</td>
                  <td className={`${td} text-muted`}>{d.expiresAt ? new Date(d.expiresAt).toLocaleDateString("en-AU") : "Never"}</td>
                  <td className={td}>{d.usageCount}</td>
                  <td className={td}><input type="checkbox" aria-label={`${d.code} active`} className="h-4 w-4 accent-brand" checked={d.active} onChange={async (e) => { await apiFetch(`/admin/discounts/${d.id}`, { method: "PUT", json: { active: e.target.checked } }); load(); }} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel className="h-fit p-5">
          <h2 className="mb-3 text-[15px] font-semibold">New code</h2>
          <form className="space-y-3" onSubmit={async (e) => {
            e.preventDefault();
            setErr(undefined);
            try {
              await apiFetch("/admin/discounts", { method: "POST", json: { code: f.code, type: f.type, value: f.type === "fixed" ? Math.round(Number(f.value) * 100) : Number(f.value), minSubtotalCents: Math.round(Number(f.min) * 100), expiresAt: f.expiresAt ? new Date(f.expiresAt).toISOString() : null } });
              show(`Code ${f.code} created`); setF({ ...f, code: "" }); load();
            } catch (x) { setErr(errMsg(x)); }
          }}>
            <div><label htmlFor="dc" className="label">Code</label><input id="dc" className="field font-mono" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} placeholder="SPRING20" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label htmlFor="dt" className="label">Type</label><select id="dt" className="field" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="percent">% off</option><option value="fixed">$ off</option><option value="free_shipping">Free delivery</option></select></div>
              <div><label htmlFor="dv" className="label">{f.type === "fixed" ? "Amount $" : "Percent"}</label><input id="dv" className="field" disabled={f.type === "free_shipping"} value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label htmlFor="dm" className="label">Min spend $</label><input id="dm" className="field" value={f.min} onChange={(e) => setF({ ...f, min: e.target.value })} /></div>
              <div><label htmlFor="de" className="label">Expires</label><input id="de" type="date" className="field" value={f.expiresAt} onChange={(e) => setF({ ...f, expiresAt: e.target.value })} /></div>
            </div>
            {err && <p className="text-[13px] text-bad">{err}</p>}
            <button className={btn.primary}>Create code</button>
          </form>
        </Panel>
      </div>
    </>
  );
}

// ---------------- Audit ----------------
export function AuditAdmin() {
  const [rows, setRows] = useState<{ id: number; at: string; user: string; action: string; detail: string; ip: string }[]>([]);
  const [q, setQ] = useState("");
  useEffect(() => { apiFetch<typeof rows>("/admin/audit").then(setRows).catch(() => {}); }, []);
  const shown = rows.filter((r) => `${r.user} ${r.action} ${r.detail}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHead title="Audit log" sub="Every admin change: who, what and when. Written automatically by the API." />
      <Panel>
        <div className="border-b border-line p-3"><input aria-label="Filter audit log" className="field h-9 max-w-xs text-[14px]" placeholder="Filter" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead className="border-b border-line bg-stone/50"><tr><th className={th}>When</th><th className={th}>Who</th><th className={th}>Action</th><th className={th}>Detail</th><th className={th}>IP</th></tr></thead>
            <tbody className="divide-y divide-line">
              {shown.map((r) => (
                <tr key={`${r.id}-${r.at}`}><td className={`${td} whitespace-nowrap text-muted`}>{dt.format(new Date(r.at))}</td><td className={td}>{r.user}</td><td className={`${td} font-mono text-[12px]`}>{r.action}</td><td className={td}>{r.detail}</td><td className={`${td} text-muted`}>{r.ip}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
