"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/client-api";
import { formatCents } from "@/lib/money";
import type { Category, Product, Variant } from "@/lib/types";
import { useToast } from "@/components/providers";
import { SearchIcon } from "@/components/ui/icons";
import { btn, PageHead, Panel, td, th } from "./shell";

const STATUS_STYLE: Record<string, string> = { Published: "bg-ok-soft text-ok", Draft: "bg-marigold-soft text-warn", Archived: "bg-stone-2 text-muted" };

export function ProductsList() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("All");
  const [items, setItems] = useState<Product[] | null>(null);
  useEffect(() => {
    const t = setTimeout(() => apiFetch<Product[]>(`/admin/products?q=${encodeURIComponent(q)}&status=${status}`).then(setItems).catch(() => setItems([])), 200);
    return () => clearTimeout(t);
  }, [q, status]);

  return (
    <>
      <PageHead
        title="Products"
        sub={items ? `${items.length} products` : " "}
        actions={<><Link href="/admin/suppliers" className={btn.ghost}>Import from supplier</Link><Link href="/admin/products/new" className={btn.primary}>Add product</Link></>}
      />
      <Panel>
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-3">
          <div className="flex gap-1">
            {["All", "Published", "Draft", "Archived"].map((s) => (
              <button key={s} onClick={() => setStatus(s)} aria-pressed={status === s} className={`rounded-[3px] px-3 py-1.5 text-[13px] font-medium ${status === s ? "bg-ink text-white" : "hover:bg-stone"}`}>{s}</button>
            ))}
          </div>
          <div className="relative ml-auto w-full sm:w-72">
            <SearchIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input aria-label="Search products" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or SKU" className="field h-9 pl-9 text-[14px]" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead className="border-b border-line bg-stone/50">
              <tr><th className={th}>Product</th><th className={th}>Category</th><th className={th}>Source</th><th className={th}>Variants</th><th className={th}>Stock</th><th className={`${th} text-right`}>Price</th><th className={th}>Status</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items?.map((p) => {
                const stock = p.variants.reduce((a, v) => a + v.stock, 0);
                const prices = p.variants.map((v) => v.priceCents);
                return (
                  <tr key={p.id} className="hover:bg-stone/60">
                    <td className={td}>
                      <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                        <span className="relative h-12 w-9 shrink-0 overflow-hidden rounded bg-stone">{p.images[0] && <Image src={p.images[0]} alt="" fill sizes="36px" className="object-cover" />}</span>
                        <span className="font-medium hover:underline">{p.name}</span>
                      </Link>
                    </td>
                    <td className={`${td} text-muted`}>{p.categorySlug}</td>
                    <td className={td}><span className="rounded bg-stone-2 px-1.5 py-0.5 text-[12px] capitalize">{p.source}</span></td>
                    <td className={td}>{p.variants.length}</td>
                    <td className={td}><span className={stock === 0 ? "font-semibold text-bad" : stock < 10 ? "font-semibold text-warn" : ""}>{stock}</span></td>
                    <td className={`${td} text-right tabular-nums`}>{prices.length ? formatCents(Math.min(...prices)) : "–"}</td>
                    <td className={td}><span className={`rounded-[3px] px-2 py-0.5 text-[12px] font-semibold ${STATUS_STYLE[p.status]}`}>{p.status}</span></td>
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

// ---- category-specific attribute fields (checked per category by the API, stored as JSONB) ----
const ATTRS: Record<string, { key: string; label: string; type?: "textarea" | "lens" | "bool" }[]> = {
  sarees: [{ key: "fabric", label: "Fabric" }, { key: "sareeLength", label: "Saree length" }, { key: "blousePiece", label: "Blouse piece" }, { key: "work", label: "Work / embellishment" }, { key: "occasion", label: "Occasion" }, { key: "care", label: "Care instructions", type: "textarea" }],
  beauty: [{ key: "netContent", label: "Net content" }, { key: "ingredients", label: "Ingredients (required by law)", type: "textarea" }, { key: "dangerousGoods", label: "Dangerous goods for air (perfume, aerosol, nail polish)", type: "bool" }],
  sunglasses: [{ key: "lensCategory", label: "Lens category (AS/NZS 1067.1)", type: "lens" }, { key: "standard", label: "Standard tested to" }, { key: "uvProtection", label: "UV protection" }, { key: "frame", label: "Frame" }],
  default: [{ key: "fabric", label: "Fabric / fibre content" }, { key: "care", label: "Care instructions (mandatory)", type: "textarea" }],
};

export function ProductEditor({ id }: { id: string }) {
  const isNew = id === "new";
  const router = useRouter();
  const { show } = useToast();
  const [p, setP] = useState<Product | null>(null);
  const [cats, setCats] = useState<Category[]>([]);
  const [err, setErr] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [newImg, setNewImg] = useState("");
  const [nv, setNv] = useState({ sku: "", size: "", colour: "", colourHex: "#222222", price: "", stock: "0" });

  const load = useCallback(() => {
    if (!isNew) apiFetch<Product>(`/admin/products/${id}`).then(setP).catch(() => setErr("Product not found"));
  }, [id, isNew]);
  useEffect(() => {
    apiFetch<Category[]>("/admin/categories").then(setCats).catch(() => {});
    if (isNew) setP({ id: 0, slug: "", name: "", brand: "", categoryId: 1, categorySlug: "t-shirts", department: "unisex", description: "", images: [], attributes: {}, countryOfOrigin: "", isNew: true, isBestSeller: false, isFestive: false, hygieneFinalSale: false, source: "own", supplierId: 1, status: "Draft", rating: 0, reviewCount: 0, createdAt: "", variants: [] });
    else load();
  }, [isNew, load]);

  if (!p) return <p className="text-muted">{err ?? "Loading…"}</p>;
  const fields = ATTRS[p.categorySlug] ?? ATTRS.default;
  const setAttr = (k: string, v: string | number | boolean) => setP({ ...p, attributes: { ...p.attributes, [k]: v } });

  const run = async (fn: () => Promise<unknown>, msg: string) => {
    setBusy(true);
    setErr(undefined);
    try {
      await fn();
      show(msg);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "That didn't work.");
    } finally {
      setBusy(false);
    }
  };

  const save = () =>
    run(async () => {
      const body = { name: p.name, brand: p.brand, description: p.description, categorySlug: p.categorySlug, department: p.department, attributes: p.attributes, hygieneFinalSale: p.hygieneFinalSale, isFestive: p.isFestive, countryOfOrigin: p.countryOfOrigin, images: p.images };
      if (isNew) {
        const created = await apiFetch<Product>("/admin/products", { method: "POST", json: body });
        if (p.images.length) await apiFetch(`/admin/products/${created.id}`, { method: "PUT", json: body });
        router.replace(`/admin/products/${created.id}`);
      } else setP(await apiFetch<Product>(`/admin/products/${p.id}`, { method: "PUT", json: body }));
    }, isNew ? "Draft created. Add variants next." : "Product saved");

  const updVariant = (v: Variant, patch: Partial<Variant>) => setP({ ...p, variants: p.variants.map((x) => (x.id === v.id ? { ...x, ...patch } : x)) });

  return (
    <>
      <Link href="/admin/products" className="text-[14px] text-muted hover:text-ink">← Products</Link>
      <PageHead
        title={isNew ? "Add product" : p.name}
        sub={isNew ? "Saved as a draft. It goes live only when you publish." : `Status: ${p.status} · ${p.source} · /${p.slug}`}
        actions={
          <>
            {!isNew && p.status === "Published" && <Link href={`/product/${p.slug}`} target="_blank" className={btn.ghost}>View in store</Link>}
            {!isNew && p.status !== "Archived" && <button disabled={busy} onClick={() => run(async () => setP(await apiFetch<Product>(`/admin/products/${p.id}/archive`, { method: "POST" })), "Archived. Past orders keep their history.")} className={btn.danger}>Archive</button>}
            <button disabled={busy} onClick={save} className={btn.dark}>Save</button>
            {!isNew && p.status !== "Published" && <button disabled={busy} onClick={() => run(async () => setP(await apiFetch<Product>(`/admin/products/${p.id}/publish`, { method: "POST" })), "Published")} className={btn.primary}>Publish</button>}
          </>
        }
      />
      {err && <p role="alert" className="mb-4 rounded-[3px] bg-bad-soft p-3 text-[14px] text-bad">{err}</p>}

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Panel className="grid gap-4 p-5 sm:grid-cols-2">
            <div className="sm:col-span-2"><label htmlFor="pn" className="label">Name</label><input id="pn" className="field" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></div>
            <div><label htmlFor="pc" className="label">Category</label>
              <select id="pc" className="field" value={p.categorySlug} onChange={(e) => setP({ ...p, categorySlug: e.target.value })}>{cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
            </div>
            <div><label htmlFor="pd" className="label">Department</label>
              <select id="pd" className="field" value={p.department} onChange={(e) => setP({ ...p, department: e.target.value as Product["department"] })}>{["women", "men", "kids", "unisex"].map((d) => <option key={d}>{d}</option>)}</select>
            </div>
            <div><label htmlFor="pb" className="label">Brand</label><input id="pb" className="field" value={p.brand} onChange={(e) => setP({ ...p, brand: e.target.value })} /></div>
            <div><label htmlFor="po" className="label">Country of origin (must be true if shown)</label><input id="po" className="field" value={p.countryOfOrigin} onChange={(e) => setP({ ...p, countryOfOrigin: e.target.value })} /></div>
            <div className="sm:col-span-2"><label htmlFor="pdesc" className="label">Description</label><textarea id="pdesc" rows={4} className="field h-auto py-3" value={p.description} onChange={(e) => setP({ ...p, description: e.target.value })} /></div>
            <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" className="h-4 w-4 accent-brand" checked={p.hygieneFinalSale} onChange={(e) => setP({ ...p, hygieneFinalSale: e.target.checked })} /> Hygiene final sale (no change-of-mind returns)</label>
            <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" className="h-4 w-4 accent-brand" checked={p.isFestive} onChange={(e) => setP({ ...p, isFestive: e.target.checked })} /> Show in festive edit</label>
          </Panel>

          <Panel className="p-5">
            <h2 className="mb-4 text-[15px] font-semibold">Category details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map((f) => (
                <div key={f.key} className={f.type === "textarea" ? "sm:col-span-2" : ""}>
                  {f.type === "bool" ? (
                    <label className="flex items-center gap-2 pt-7 text-[14px]"><input type="checkbox" className="h-4 w-4 accent-brand" checked={!!p.attributes[f.key]} onChange={(e) => setAttr(f.key, e.target.checked)} />{f.label}</label>
                  ) : (
                    <>
                      <label htmlFor={`a-${f.key}`} className="label">{f.label}</label>
                      {f.type === "textarea" ? (
                        <textarea id={`a-${f.key}`} rows={3} className="field h-auto py-3" value={String(p.attributes[f.key] ?? "")} onChange={(e) => setAttr(f.key, e.target.value)} />
                      ) : f.type === "lens" ? (
                        <select id={`a-${f.key}`} className="field" value={String(p.attributes[f.key] ?? "")} onChange={(e) => setAttr(f.key, Number(e.target.value))}>
                          <option value="">Choose</option>
                          {[0, 1, 2, 3, 4].map((n) => <option key={n} value={n}>Category {n}{n === 4 ? " (not for driving)" : ""}</option>)}
                        </select>
                      ) : (
                        <input id={`a-${f.key}`} className="field" value={String(p.attributes[f.key] ?? "")} onChange={(e) => setAttr(f.key, e.target.value)} />
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          </Panel>

          {!isNew && (
            <Panel>
              <div className="flex items-center justify-between border-b border-line p-4">
                <h2 className="text-[15px] font-semibold">Variants (size × colour)</h2>
                <span className="text-[13px] text-muted">Price and stock live here, not on the product</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px]">
                  <thead className="border-b border-line bg-stone/50"><tr><th className={th}>SKU</th><th className={th}>Colour</th><th className={th}>Size</th><th className={th}>Price $</th><th className={th}>Was $</th><th className={th}>Stock</th><th className={th}>Active</th><th className={th} /></tr></thead>
                  <tbody className="divide-y divide-line">
                    {p.variants.map((v) => (
                      <tr key={v.id}>
                        <td className={`${td} font-mono text-[12px]`}>{v.sku}</td>
                        <td className={td}><span className="flex items-center gap-2"><span className="h-4 w-4 rounded-full border border-black/15" style={{ background: v.colourHex }} />{v.colour}</span></td>
                        <td className={td}>{v.size}</td>
                        <td className={td}><input aria-label={`Price for ${v.sku}`} className="field h-9 w-24" inputMode="decimal" value={(v.priceCents / 100).toFixed(2)} onChange={(e) => updVariant(v, { priceCents: Math.round(parseFloat(e.target.value || "0") * 100) })} /></td>
                        <td className={td}><input aria-label={`Was price for ${v.sku}`} className="field h-9 w-24" inputMode="decimal" value={v.compareAtCents ? (v.compareAtCents / 100).toFixed(2) : ""} placeholder="–" onChange={(e) => updVariant(v, { compareAtCents: e.target.value ? Math.round(parseFloat(e.target.value) * 100) : null })} /></td>
                        <td className={td}><input aria-label={`Stock for ${v.sku}`} className="field h-9 w-20" inputMode="numeric" value={v.stock} onChange={(e) => updVariant(v, { stock: Number(e.target.value.replace(/\D/g, "")) })} /></td>
                        <td className={td}><input type="checkbox" aria-label={`Active ${v.sku}`} className="h-4 w-4 accent-brand" checked={v.active} onChange={(e) => updVariant(v, { active: e.target.checked })} /></td>
                        <td className={td}>
                          <button className="text-[13px] font-semibold text-brand hover:underline" onClick={() => run(async () => {
                            await apiFetch(`/admin/variants/${v.id}`, { method: "PUT", json: { priceCents: v.priceCents, compareAtCents: v.compareAtCents, active: v.active } });
                            setP(await apiFetch<Product>(`/admin/variants/${v.id}/stock`, { method: "PUT", json: { stock: v.stock, reason: "manual edit" } }));
                          }, `${v.sku} saved`)}>Save</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <form
                className="grid gap-2 border-t border-line p-4 sm:grid-cols-[1fr_1fr_80px_60px_100px_80px_auto]"
                onSubmit={(e) => {
                  e.preventDefault();
                  run(async () => {
                    setP(await apiFetch<Product>(`/admin/products/${p.id}/variants`, { method: "POST", json: { ...nv, priceCents: Math.round(parseFloat(nv.price) * 100), stock: Number(nv.stock) } }));
                    setNv({ sku: "", size: "", colour: "", colourHex: "#222222", price: "", stock: "0" });
                  }, "Variant added");
                }}
              >
                <input aria-label="New SKU" placeholder="SKU" className="field h-10" value={nv.sku} onChange={(e) => setNv({ ...nv, sku: e.target.value.toUpperCase() })} />
                <input aria-label="New colour" placeholder="Colour" className="field h-10" value={nv.colour} onChange={(e) => setNv({ ...nv, colour: e.target.value })} />
                <input aria-label="New size" placeholder="Size" className="field h-10" value={nv.size} onChange={(e) => setNv({ ...nv, size: e.target.value })} />
                <input aria-label="Swatch colour" type="color" className="h-10 w-full rounded-[3px] border border-line" value={nv.colourHex} onChange={(e) => setNv({ ...nv, colourHex: e.target.value })} />
                <input aria-label="New price" placeholder="Price $" inputMode="decimal" className="field h-10" value={nv.price} onChange={(e) => setNv({ ...nv, price: e.target.value })} />
                <input aria-label="New stock" placeholder="Stock" inputMode="numeric" className="field h-10" value={nv.stock} onChange={(e) => setNv({ ...nv, stock: e.target.value })} />
                <button disabled={busy || !nv.sku || !nv.price} className={btn.dark}>Add variant</button>
              </form>
            </Panel>
          )}
        </div>

        <Panel className="h-fit p-5">
          <h2 className="mb-3 text-[15px] font-semibold">Photos</h2>
          <ul className="grid grid-cols-3 gap-2">
            {p.images.map((src, i) => (
              <li key={src} className="group relative aspect-[3/4] overflow-hidden rounded-[3px] bg-stone">
                <Image src={src} alt="" fill sizes="110px" className="object-cover" />
                <button onClick={() => setP({ ...p, images: p.images.filter((_, j) => j !== i) })} className="absolute right-1 top-1 rounded bg-white/90 px-1.5 text-[12px] font-semibold text-bad opacity-0 group-hover:opacity-100 focus:opacity-100">Remove</button>
                {i === 0 && <span className="absolute bottom-1 left-1 rounded bg-ink/80 px-1.5 text-[11px] text-white">Main</span>}
              </li>
            ))}
          </ul>
          <CloudinaryUpload onUploaded={(url) => setP({ ...p, images: [...p.images, url] })} />
          <div className="mt-3 flex gap-2">
            <input aria-label="Image URL" placeholder="…or paste an image URL" className="field h-10 text-[13px]" value={newImg} onChange={(e) => setNewImg(e.target.value)} />
            <button className={btn.ghost} disabled={!/^https:\/\//.test(newImg)} onClick={() => { setP({ ...p, images: [...p.images, newImg] }); setNewImg(""); }}>Add</button>
          </div>
          <p className="mt-3 text-[12px] text-muted">Remember to Save. Use photos of the actual item, and only supplier photos you have written permission to use.</p>
        </Panel>
      </div>
    </>
  );
}

/** Signed direct upload to Cloudinary: the API signs, the browser uploads, the secret never leaves the server. */
function CloudinaryUpload({ onUploaded }: { onUploaded: (url: string) => void }) {
  const [msg, setMsg] = useState<string>();
  return (
    <label className="mt-3 flex cursor-pointer items-center justify-center rounded-[3px] border-2 border-dashed border-line p-4 text-[14px] font-medium text-ink-2 hover:border-ink">
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setMsg("Uploading…");
          try {
            const sig = await apiFetch<{ cloudName: string; apiKey: string; timestamp: number; signature: string; folder: string }>("/admin/media/signature");
            const fd = new FormData();
            fd.append("file", file);
            fd.append("api_key", sig.apiKey);
            fd.append("timestamp", String(sig.timestamp));
            fd.append("signature", sig.signature);
            fd.append("folder", sig.folder);
            const r = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, { method: "POST", body: fd });
            if (!r.ok) throw new Error("Upload failed");
            onUploaded((await r.json()).secure_url);
            setMsg(undefined);
          } catch (x) {
            setMsg(x instanceof ApiError ? x.message : "Upload failed. Check the Cloudinary settings.");
          }
        }}
      />
      {msg ?? "Upload photo"}
    </label>
  );
}
