"use client";
import { createContext, useCallback, useContext, useLayoutEffect as useEffect, useMemo, useRef, useState } from "react";
import { PASSPORT_KEY, WALLET_KEY } from "@/lib/beasiswa-content";
import { assess, cleanProfile } from "@/lib/beasiswa-cms/schema";
import { phrase } from "@/lib/beasiswa-cms/copy";
import { nextWindow, registrationOpen } from "@/lib/beasiswa-cms/schedule";
import { prefersReducedMotion } from "@/lib/motion";
import { useToast } from "@/components/ui/toast";
import { ScholarshipModal } from "./scholarship-modal";

const Ctx = createContext(null);
export const useBeasiswa = () => useContext(Ctx);

export function setHash(value) {
  try {
    history.replaceState(null, "", `${location.pathname}${location.search}${value ? `#${value}` : ""}`);
  } catch {}
}

export function smoothTo(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
}

const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key, v) => {
  try {
    if (v == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(v));
  } catch {}
};

/**
 * State bersama halaman Beasiswa:
 * - `focus`      : slug yang disorot (tag hero ↔ toples, penggaris, dial)
 * - `threshold`  : ambang cakupan minimal di penggaris (0–100)
 * - `passport`   : isian paspor kelayakan (localStorage `sisfor:beasiswa:paspor`; null = belum diisi)
 * - `results`    : { [slug]: evaluate() } — dihitung dari paspor (atau DEFAULT_PASSPORT bila belum diisi)
 * - `wallet`     : slug yang disimpan (localStorage `sisfor:beasiswa:dompet`)
 * - `now`        : tanggal klien (null saat SSR agar hitung mundur tidak membuat hidrasi meleset)
 * - modal piagam (`open(slug)`); deep link `#beasiswa-<slug>`
 */
export function BeasiswaProvider({ data, preview, children }) {
  const toast = useToast();
  const [now, setNow] = useState(null);
  const [focus, setFocus] = useState(data.items[0]?.slug ?? null);
  const [threshold, setThreshold] = useState(0);
  const [passport, setPassportState] = useState(null);
  const [wallet, setWalletState] = useState([]);
  const [modal, setModal] = useState(null);
  const walletRef = useRef(wallet);
  walletRef.current = wallet;
  const defaultProfile = useMemo(() => cleanProfile(null, data.choices), [data.choices]);
  const visible = useMemo(() => new Set(data.blocks.filter((block) => block.visible).map((block) => block.key)), [data.blocks]);

  useEffect(() => {
    let timer;
    function tick() {
      clearTimeout(timer);
      setNow(new Date());
      timer = setTimeout(tick, 60_000 - Date.now() % 60_000);
    }
    tick();
    document.addEventListener("visibilitychange", tick);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", tick); };
  }, []);

  useEffect(() => {
    if (preview) return;
    const p = read(PASSPORT_KEY, null);
    if (p) setPassportState(cleanProfile(p, data.choices));
    const w = read(WALLET_KEY, []);
    if (Array.isArray(w)) setWalletState(w.filter((s) => data.items.some((it) => it.slug === s)));
  }, [data.items, data.choices, preview]);

  const items = useMemo(() => data.items.map((s) => {
    const window = nextWindow(s, now);
    return { ...s, window, registrationOpen: registrationOpen(s, now, window) };
  }), [data.items, now]);
  const bySlug = useCallback((slug) => items.find((s) => s.slug === slug) ?? null, [items]);

  const results = useMemo(() => {
    return Object.fromEntries(data.items.map((s) => [s.slug, assess(s, passport ?? defaultProfile, data.choices, data.copy.cek)]));
  }, [data.items, data.choices, data.copy.cek, passport, defaultProfile]);

  const setPassport = useCallback((patch) => {
    setPassportState((prev) => {
      const next = cleanProfile({ ...(prev ?? defaultProfile), ...patch }, data.choices);
      if (!preview) write(PASSPORT_KEY, next);
      return next;
    });
  }, [data.choices, defaultProfile, preview]);
  const clearPassport = useCallback(() => {
    if (!preview) write(PASSPORT_KEY, null);
    setPassportState(null);
  }, [preview]);

  const setWallet = useCallback((updater) => {
    setWalletState((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (!preview) write(WALLET_KEY, next);
      return next;
    });
  }, [preview]);

  const toggleSave = useCallback(
    (slug) => {
      const s = bySlug(slug);
      if (!s) return;
      if (walletRef.current.includes(slug)) {
        const at = walletRef.current.indexOf(slug);
        setWallet((w) => w.filter((x) => x !== slug));
        toast.info(data.copy.toast.removed, {
          appearance: "beasiswa",
          description: s.name,
          action: { label: data.copy.halaman.undo, onClick: () => setWallet((w) => (w.includes(slug) ? w : [...w.slice(0, at), slug, ...w.slice(at)])) },
        });
      } else {
        setWallet((w) => [...w, slug]);
        toast.success(data.copy.toast.saved, {
          appearance: "beasiswa",
          description: s.window ? phrase(s.window.state === "buka" ? data.copy.toast.savedClose : data.copy.toast.savedOpen, { nama: s.name, hari: s.window.days }) : s.name,
          action: visible.has("dompet") ? { label: data.copy.toast.viewWallet, onClick: () => smoothTo("dompet") } : undefined,
        });
      }
    },
    [bySlug, data.copy, setWallet, toast, visible]
  );

  const open = useCallback((slug) => {
    setModal(slug);
    setHash(slug ? `beasiswa-${slug}` : "");
  }, []);
  const close = useCallback(() => {
    setModal(null);
    setHash("");
  }, []);

  useEffect(() => {
    const fromHash = () => {
      const m = location.hash.match(/^#beasiswa-(.+)$/);
      if (m && data.items.some((s) => s.slug === m[1])) setModal(m[1]);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [data.items]);

  const value = useMemo(
    () => ({ ...data, items, now, bySlug, focus, setFocus, threshold, setThreshold, passport, defaultProfile, setPassport, clearPassport, results, wallet, setWallet, toggleSave, open, preview, visible }),
    [data, items, now, bySlug, focus, threshold, passport, defaultProfile, setPassport, clearPassport, results, wallet, setWallet, toggleSave, open, preview, visible]
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <ScholarshipModal slug={modal} onSlug={open} onClose={close} />
    </Ctx.Provider>
  );
}
