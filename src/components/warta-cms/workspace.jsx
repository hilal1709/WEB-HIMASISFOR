"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { stagger, animate } from "animejs";
import { Spotlight } from "@/components/aceternity/spotlight";
import { Cover } from "@/components/berita/cover";
import { LottieIllustration } from "@/components/media/lottie-illustration";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/modal";
import { categoryLabel, WARTA_DEFAULTS } from "@/lib/warta-config";
import { wartaItem, WARTA_KINDS } from "@/lib/warta-items";
import { fmtDate } from "@/lib/berita-content";
import { prefersReducedMotion } from "@/lib/motion";
import { SelectField, TextField } from "./fields";
import { ItemEditor } from "./item-editor";
import { PageEditor } from "./page-editor";

const endpoint = "/api/warta/cms";
const labels = { berita: "Berita", artikel: "Artikel", agenda: "Agenda", halaman: "Halaman Warta" };
const statuses = { draf: "Draf", terjadwal: "Terjadwal", terbit: "Terbit" };
const messages = {
  save: "Draf disimpan", publish: "Perubahan diterbitkan", discard: "Draf dibuang",
  delete: "Konten dihapus", unpublish: "Publikasi ditarik",
};

async function api(url, options) {
  const response = await fetch(url, { cache: "no-store", ...options });
  const json = await response.json().catch(() => null);
  if (!response.ok || !json?.success) {
    const error = new Error(json?.error || "Permintaan gagal. Coba lagi.");
    error.fields = json?.fields ?? {};
    error.status = response.status;
    throw error;
  }
  return json.data;
}

function EditorialLoading() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const animation = animate(ref.current.querySelectorAll("[data-line]"), {
      opacity: [0.4, 1, 0.4], scaleX: [0.65, 1, 1], duration: 1200,
      delay: stagger(130), loop: true, ease: "inOutSine",
    });
    return () => animation.revert();
  }, []);
  return <div ref={ref} role="status" className="border-y border-line py-6">
    <span className="sr-only">Memuat ruang redaksi</span>
    {[1, 2, 3, 4].map((id) => <div key={id} aria-hidden="true" className="grid grid-cols-[38%_1fr_5rem] items-center gap-5 border-b border-line py-6 last:border-b-0">
      <span data-line className="h-2 origin-left rounded-sm bg-maroon/25" />
      <span data-line className="h-2 origin-left rounded-sm bg-navy/15" />
      <span data-line className="h-2 origin-left rounded-sm bg-navy/15" />
    </div>)}
  </div>;
}

function Inventory({ rows, kind, config, onOpen }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [focus, setFocus] = useState(null);
  const [limit, setLimit] = useState(30);
  const search = query.trim().toLocaleLowerCase("id");
  const pageRows = rows.filter((row) => row.kind === kind &&
    (!status || (status === "draf" ? row.draftAt || row.status === "draf" : row.status === status)) &&
    (!search || [row.title, row.category, categoryLabel(config, kind, row.category)].some((part) => part?.toLocaleLowerCase("id").includes(search))));
  const featured = pageRows.find((row) => row.key === focus && row.cover);
  const hasCovers = pageRows.some((row) => row.cover);

  return <div className="space-y-5">
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(8.5rem,0.64fr)] gap-3 sm:grid-cols-[minmax(12rem,23rem)_12rem]">
      <TextField label="Cari judul atau kategori" type="search" value={query} onChange={(next) => { setQuery(next); setLimit(30); }} />
      <SelectField label="Status" value={status} onChange={(next) => { setStatus(next); setLimit(30); }}
        options={[["", "Semua status"], ...Object.entries(statuses)]} />
    </div>
    {pageRows.length ? (
      <div className={`relative ${hasCovers ? "xl:pr-52" : ""}`}>
        <div className="hidden grid-cols-[minmax(0,1.8fr)_minmax(6rem,0.5fr)_minmax(8rem,0.6fr)_7rem] gap-4 border-b border-t border-line px-4 py-3 text-xs font-semibold text-navy/70 md:grid">
          <span>Judul</span><span>Kategori</span><span>Status</span><span>Diperbarui</span>
        </div>
        <ul className="divide-y divide-line border-b border-line">
          {pageRows.slice(0, limit).map((row) => <li key={row.key}>
            <button type="button" onClick={() => onOpen(kind, row.key)} onPointerEnter={(event) => { if (event.pointerType === "mouse") setFocus(row.key); }}
              onPointerLeave={() => setFocus(null)} onFocus={() => setFocus(row.key)} onBlur={() => setFocus(null)}
              className="grid w-full items-center gap-x-4 gap-y-1 px-4 py-4 text-left text-sm text-navy outline-none transition-colors hover:bg-cream-2 focus-visible:bg-cream-2 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-maroon md:grid-cols-[minmax(0,1.8fr)_minmax(6rem,0.5fr)_minmax(8rem,0.6fr)_7rem]">
              <span className="break-words font-semibold">{row.title || "Tanpa judul"}</span>
              <span className="break-words text-xs text-navy/70 md:text-sm">{categoryLabel(config, kind, row.category) || "—"}</span>
              <span className="text-xs font-medium text-maroon">
                {statuses[row.status]}{row.draftAt && row.status !== "draf" ? " · Ada draf" : ""}
              </span>
              <time dateTime={row.updatedAt} className="text-xs tabular-nums text-navy/70">{fmtDate(row.updatedAt)}</time>
            </button>
          </li>)}
        </ul>
        {featured && <div key={featured.key} aria-hidden="true" className="pointer-events-none absolute right-0 top-0 hidden w-48 rounded-md border border-line bg-white p-1.5 shadow-lg motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200 xl:block">
          <Cover src={featured.cover} className="aspect-[16/10] rounded-sm" />
        </div>}
        {limit < pageRows.length && <Button variant="outline-navy" type="button" className="mt-4" onClick={() => setLimit(limit + 30)}>Muat lagi</Button>}
      </div>
    ) : <div className="grid justify-items-center border-y border-line px-6 py-10 text-center">
      {!search && !status && <LottieIllustration src="/lottie/empty-news.json" className="mb-4 w-24" />}
      <p className="font-serif text-xl text-navy">{search || status ? "Tidak ada hasil" : `Belum ada ${labels[kind].toLowerCase()}`}</p>
      {Boolean(search || status) && <Button type="button" variant="link" onClick={() => { setQuery(""); setStatus(""); }}>Bersihkan filter</Button>}
    </div>}
  </div>;
}

function Preview({ snapshot, kind, onClose }) {
  const [compact, setCompact] = useState(false);
  const query = new URLSearchParams({ kind, key: snapshot.key ?? "", revision: snapshot.revision });
  return <section aria-label="Pratinjau Warta" className="relative isolate overflow-hidden rounded-lg border border-navy bg-navy p-3 sm:p-4">
    <Spotlight fill="#c9a227" className="-left-12 -top-1/2 motion-reduce:hidden" />
    <div className="relative mb-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap gap-2" aria-label="Lebar pratinjau">
        <Button type="button" size="sm" variant={compact ? "navy" : "maroon"} aria-pressed={!compact} onClick={() => setCompact(false)}>Desktop</Button>
        <Button type="button" size="sm" variant={compact ? "maroon" : "navy"} aria-pressed={compact} onClick={() => setCompact(true)}>Ponsel</Button>
      </div>
      <Button type="button" variant="outline-navy" size="sm" onClick={onClose}>Tutup pratinjau</Button>
    </div>
    <iframe src={`/admin/warta/pratinjau?${query}`} title="Pratinjau draf Warta"
      sandbox="allow-same-origin allow-scripts allow-popups" className={`relative mx-auto block h-[min(73dvh,800px)] min-h-96 max-w-full rounded-sm border border-line bg-cream ${compact ? "w-[390px]" : "w-full"}`} />
  </section>;
}

export function WartaWorkspace() {
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(null);
  const [pageValue, setPageValue] = useState(WARTA_DEFAULTS);
  const [mode, setMode] = useState("list");
  const [kind, setKind] = useState("berita");
  const [item, setItem] = useState(null);
  const [itemValue, setItemValue] = useState(null);
  const [pending, setPending] = useState("load");
  const [uploads, setUploads] = useState(0);
  const [failure, setFailure] = useState("");
  const [notice, setNotice] = useState("");
  const [errors, setErrors] = useState({});
  const [confirm, setConfirm] = useState(null);
  const heading = useRef(null);
  const previewHeading = useRef(false);
  const actionLock = useRef(false);
  const confirmTrigger = useRef(null);

  const initial = useCallback(async () => {
    setPending("load");
    setFailure("");
    try {
      const data = await api(endpoint);
      setRows(data.rows);
      setPage(data.page);
      setPageValue(data.page.value);
    } catch (error) {
      setFailure(error.message);
    } finally {
      setPending("");
    }
  }, []);
  useEffect(() => { initial(); }, [initial]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(timer);
  }, [notice]);

  const itemDirty = item && JSON.stringify(itemValue) !== JSON.stringify(item.value);
  const pageDirty = page && JSON.stringify(pageValue) !== JSON.stringify(page.value);
  useEffect(() => {
    if (!itemDirty && !pageDirty) return;
    const stop = (event) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener("beforeunload", stop);
    return () => window.removeEventListener("beforeunload", stop);
  }, [itemDirty, pageDirty]);

  useEffect(() => {
    if (previewHeading.current) {
      heading.current?.focus();
      previewHeading.current = false;
    }
  }, [mode]);

  const pageMode = mode === "page" || mode === "pagePreview";
  const itemMode = mode === "item" || mode === "itemPreview";
  const previewMode = mode === "pagePreview" || mode === "itemPreview";
  const editing = mode === "page" || mode === "item";
  const current = pageMode ? page : item;
  const value = pageMode ? pageValue : itemValue;
  const dirty = pageMode ? pageDirty : itemDirty;
  const currentKind = pageMode ? "halaman" : kind;
  const blocked = Boolean(pending || uploads);
  const onUploading = useCallback((active) => setUploads((count) => Math.max(0, count + (active ? 1 : -1))), []);

  function show(nextMode) {
    setFailure("");
    setNotice("");
    setErrors({});
    previewHeading.current = true;
    setMode(nextMode);
  }

  function navigate(nextMode, nextKind) {
    const go = () => {
      if (nextKind) setKind(nextKind);
      if (itemMode) { setItem(null); setItemValue(null); }
      show(nextMode);
    };
    if (itemDirty && itemMode && nextMode !== "item") {
      confirmTrigger.current = document.activeElement;
      setConfirm({ title: "Tinggalkan naskah?", description: "Perubahan sejak simpan terakhir akan hilang.", label: "Tinggalkan", go });
    } else go();
  }

  async function open(nextKind, key = "") {
    setPending("item");
    setFailure("");
    try {
      const loaded = key ? await api(`${endpoint}?${new URLSearchParams({ kind: nextKind, key })}`)
        : { key: "", status: "draf", revision: "baru", draftAt: null, value: wartaItem(nextKind) };
      setKind(nextKind);
      setItem(loaded);
      setItemValue(loaded.value);
      show("item");
    } catch (error) {
      setFailure(error.message);
    } finally {
      setPending("");
    }
  }

  function patch(snapshot) {
    if (pageMode) { setPage(snapshot); setPageValue(snapshot.value); }
    else { setItem(snapshot); setItemValue(snapshot?.value ?? null); }
  }

  async function perform(action) {
    if (actionLock.current || !current || uploads) return;
    actionLock.current = true;
    setPending(action);
    setFailure("");
    setNotice("");
    setErrors({});
    const call = (verb, baseline) => api(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: currentKind, key: baseline.key ?? "", revision: baseline.revision, action: verb, value: verb === "save" ? value : undefined }),
    });
    try {
      let baseline = current;
      if (["preview", "publish"].includes(action) && (dirty || !baseline.draftAt)) {
        baseline = await call("save", baseline);
        patch(baseline);
      }
      if (action === "preview") {
        show(pageMode ? "pagePreview" : "itemPreview");
      } else {
        const result = await call(action, baseline);
        patch(result?.revision === "baru" ? null : result);
        if (!result || result.revision === "baru") show("list");
        setNotice(result?.status === "terjadwal" && action === "publish" ? "Publikasi dijadwalkan" : messages[action]);
      }
      try {
        const inventory = await api(endpoint);
        setRows(inventory.rows);
      } catch {
        setFailure("Daftar gagal diperbarui. Muat ulang setelah menyimpan isian.");
      }
    } catch (error) {
      setErrors(error.fields ?? {});
      setFailure(error.message);
    } finally {
      setPending("");
      actionLock.current = false;
    }
  }

  function confirmAction(action) {
    const details = {
      publish: { title: "Terbitkan perubahan?", description: "Versi ini akan menggantikan versi yang sedang tayang, sesuai jadwal terbit.", label: "Terbitkan" },
      discard: { title: "Buang draf?", description: "Isian dalam draf ini akan dihapus.", label: "Buang draf", destructive: true },
      unpublish: { title: "Tarik publikasi?", description: "Item akan hilang dari Warta publik dan tetap dapat disunting.", label: "Tarik publikasi", destructive: true },
      delete: { title: "Hapus konten?", description: "Item beserta drafnya akan dihapus secara permanen.", label: "Hapus", destructive: true },
    };
    confirmTrigger.current = document.activeElement;
    setConfirm({ ...details[action], go: () => perform(action) });
  }

  const title = pageMode ? "Halaman Warta" : itemMode ? (item?.key ? `Sunting ${labels[kind].toLowerCase()}` : `${labels[kind]} baru`) : "Ruang Redaksi";
  const status = pageMode ? (page?.publishedAt ? "Terbit" : "Bawaan") : statuses[item?.status];

  return <div className="mx-auto max-w-[92rem] text-navy [caret-color:var(--maroon)] selection:bg-gold/30">
    <header className="border-b border-line pb-5">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="min-w-0">
          <h1 ref={heading} tabIndex={-1} className="font-serif text-3xl leading-tight text-navy outline-none sm:text-4xl">{title}</h1>
          {itemMode && item?.status === "terbit" && item.publishedSlug && <a href={kind === "agenda" ? `/berita?rubrik=agenda#agenda-${item.publishedSlug}` : `/berita/${item.publishedSlug}`}
            target="_blank" rel="noreferrer" className="u-gold mt-2 inline-block text-sm text-maroon">Buka versi terbit</a>}
        </div>
        <div className="flex flex-wrap gap-2">
          {mode !== "list" && <Button type="button" variant="ghost" onClick={() => navigate("list")} disabled={blocked}>Kembali ke daftar</Button>}
          <Button asChild variant="outline-navy"><a href="/berita" target="_blank" rel="noreferrer">Buka Warta</a></Button>
        </div>
      </div>
      {page && mode === "list" && <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Bagian Ruang Redaksi" className="flex flex-wrap items-center gap-1">
          {WARTA_KINDS.map((id) => <Button key={id} variant={id === kind ? "maroon" : "ghost"} type="button" aria-pressed={id === kind} className="max-sm:h-9 max-sm:px-2.5"
            onClick={() => navigate("list", id)} disabled={blocked}>{labels[id]}</Button>)}
          <span aria-hidden="true" className="mx-1 h-6 w-px bg-line" />
          <Button variant="outline-navy" type="button" className="max-sm:h-9 max-sm:px-2.5" onClick={() => navigate("page")} disabled={blocked}>
            Halaman Warta{pageDirty ? " · Belum disimpan" : ""}
          </Button>
        </nav>
        <Button variant="maroon" type="button" onClick={() => open(kind)} disabled={blocked}>{labels[kind]} baru</Button>
      </div>}
    </header>

    {notice && <div className="mt-4 flex w-fit max-w-full items-center gap-4 rounded-md border border-gold/45 border-t-gold bg-maroon-deep px-3.5 py-2.5 text-sm text-white motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200">
      <p role="status" className="font-semibold">{notice}</p>
      <button type="button" onClick={() => setNotice("")} className="text-xs text-white/85 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-gold">Tutup</button>
    </div>}

    {failure && <div className="my-4">
      <Banner variant="danger" title={failure} className="border-l">
        {!page && <Button variant="outline-navy" type="button" size="sm" onClick={initial} disabled={blocked}>Coba lagi</Button>}
      </Banner>
    </div>}
    {pending === "load" || pending === "item" ? <div className="pt-6"><EditorialLoading /></div> : <>
      {mode === "list" && page && <div className="pt-6"><Inventory key={kind} rows={rows} kind={kind} config={page.value} onOpen={open} /></div>}
      {editing && current && (
        <div className="pt-6">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div className="flex flex-wrap items-center gap-3 text-sm text-navy/70" role="status">
              <span className="rounded-sm border border-line bg-white px-2 py-1 text-xs font-semibold text-navy">{status}</span>
              {dirty ? "Perubahan belum disimpan" : (current.draftAt ? `Draf tersimpan · ${fmtDate(current.draftAt)}` : "")}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline-navy" type="button" onClick={() => perform("save")} disabled={blocked || (!dirty && !(!current.draftAt && !pageMode && !item.key))} loading={pending === "save"}>Simpan draf</Button>
              <Button variant="outline-navy" type="button" onClick={() => perform("preview")} disabled={blocked} loading={pending === "preview"}>Pratinjau</Button>
              <Button variant="maroon" type="button" onClick={() => confirmAction("publish")} disabled={blocked || (!dirty && !current.draftAt)}>Terbitkan</Button>
            </div>
          </div>
          <fieldset disabled={Boolean(pending)} className="min-w-0">
            {mode === "page" && <PageEditor value={pageValue} setValue={setPageValue} rows={rows} errors={errors} onUploading={onUploading} />}
            {mode === "item" && <ItemEditor kind={kind} value={itemValue} onChange={setItemValue} config={page.value} errors={errors} onUploading={onUploading} />}
          </fieldset>
          <div className="mt-10 flex flex-wrap gap-2 border-t border-line py-4">
            {current.draftAt && <Button variant="ghost" type="button" className="text-maroon" onClick={() => confirmAction("discard")} disabled={blocked}>Buang draf</Button>}
            {itemMode && item.publishedSlug && <Button variant="ghost" type="button" className="text-maroon" onClick={() => confirmAction("unpublish")} disabled={blocked}>Tarik publikasi</Button>}
            {itemMode && item.key && <Button variant="ghost" type="button" className="text-maroon" onClick={() => confirmAction("delete")} disabled={blocked}>Hapus item</Button>}
          </div>
        </div>
      )}
      {previewMode && current && <div className="pt-6"><Preview snapshot={current} kind={currentKind} onClose={() => show(pageMode ? "page" : "item")} /></div>}
    </>}
    <ConfirmModal open={Boolean(confirm)} onOpenChange={(open) => { if (!open) setConfirm(null); }}
      title={confirm?.title} description={confirm?.description} confirmLabel={confirm?.label} destructive={confirm?.destructive}
      onCloseAutoFocus={(event) => {
        if (confirmTrigger.current?.isConnected) {
          event.preventDefault();
          const target = confirmTrigger.current.disabled ? heading.current : confirmTrigger.current;
          target?.focus({ preventScroll: true });
        }
      }}
      onConfirm={() => { const go = confirm.go; setConfirm(null); go(); }} />
  </div>;
}
