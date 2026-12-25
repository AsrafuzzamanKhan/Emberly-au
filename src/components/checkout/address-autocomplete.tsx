"use client";

import { useEffect, useId, useRef, useState } from "react";
import { fetchSuggestions, placesEnabled, type ParsedAddress, type Suggestion } from "./google-places";
import { PinIcon } from "@/components/ui/icons";

/**
 * Street address input with suggestions after 3 characters (250 ms debounce).
 * Keyboard: up/down to move, Enter to pick, Escape to close. Falls back to a plain input if Google fails.
 */
export function AddressAutocomplete({
  value, onChange, onPick, error, id,
}: { value: string; onChange: (v: string) => void; onPick: (a: ParsedAddress) => void; error?: string; id: string }) {
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [failed, setFailed] = useState(false);
  const listId = useId();
  const skip = useRef(false);
  const wrap = useRef<HTMLDivElement>(null);
  const live = placesEnabled();

  useEffect(() => {
    if (skip.current) { skip.current = false; return; }
    if (!live || failed || value.trim().length < 3) { setItems([]); setOpen(false); return; }
    const t = setTimeout(async () => {
      try {
        const res = await fetchSuggestions(value);
        setItems(res);
        setOpen(res.length > 0);
        setActive(-1);
      } catch {
        setFailed(true); // plain input from now on
      }
    }, 250);
    return () => clearTimeout(t);
  }, [value, failed, live]);

  useEffect(() => {
    const h = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const pick = async (s: Suggestion) => {
    setOpen(false);
    try {
      const a = await s.resolve();
      skip.current = true;
      onPick(a);
    } catch {
      setFailed(true);
    }
  };

  return (
    <div ref={wrap} className="relative">
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (!open) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
          else if (e.key === "Enter" && active >= 0) { e.preventDefault(); pick(items[active]); }
          else if (e.key === "Escape") setOpen(false);
        }}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        autoComplete="address-line1"
        placeholder="Start typing your address"
        className={`field ${error ? "field-error" : ""}`}
      />
      <div className="pop absolute inset-x-0 top-[calc(100%+4px)] z-30 overflow-hidden rounded-[4px] border border-line bg-white shadow-xl" data-open={open} hidden={!open}>
        <ul id={listId} role="listbox" aria-label="Address suggestions">
          {items.map((s, i) => (
            <li key={s.id} id={`${listId}-${i}`} role="option" aria-selected={active === i}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(s)} className={`flex w-full items-start gap-3 px-4 py-3 text-left ${active === i ? "bg-stone" : "hover:bg-stone"}`}>
                <PinIcon size={18} className="mt-0.5 shrink-0 text-muted" />
                <span>
                  <span className="block text-[15px] font-medium">{s.main}</span>
                  <span className="block text-[13px] text-muted">{s.secondary}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="border-t border-line px-4 py-2 text-right text-[11px] text-muted">powered by Google</p>
      </div>
      {error && <p id={`${id}-err`} className="mt-1.5 text-[13px] text-bad">{error}</p>}
    </div>
  );
}
