"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { animate, stagger } from "animejs";
import { useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";
import { ConfirmModal, Modal, ModalContent, ModalDescription, ModalTitle } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { LottieIllustration } from "@/components/media/lottie-illustration";
import { LordIcon } from "@/components/media/lord-icon";
import { findRedundancy } from "@/lib/cms/redundancy";
import { BLOCKS } from "@/lib/layanan-cms/schema";
import { fmtStamp } from "@/lib/layanan-content";
import { prefersReducedMotion } from "@/lib/motion";
import { Flip } from "@/lib/scroll";
import { cn } from "@/lib/utils";
import { BlockEditor, editorTitle, firstPane, locateField } from "./block-editor";
import { OrderButtons, moved } from "./editor-fields";
import styles from "./workspace.module.css";

const PREVIEW = "/admin/layanan-akademik/pratinjau";
const API = "/api/layanan/cms";
const LIVE = "/layanan-akademik";

async function request(method = "GET", payload, signal) {
  const result = await fetch(API, {
    method,
    cache: "no-store",
    signal,
    ...(payload && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }),
  });
  const body = await result.json().catch(() => ({}));
  if (!result.ok || !body.success) throw Object.assign(new Error(body.error || "Perubahan gagal diproses. Coba lagi."), { status: result.status, path: body.path });
  return body.data;
}

function LoadingCanvas() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const animation = animate(ref.current.querySelectorAll("[data-skeleton]"), {
      opacity: [0.52, 1], translateY: [5, 0], duration: 530, delay: stagger(70), ease: "outExpo",
    });
    return () => animation.revert();
  }, []);
  return <div ref={ref} role="status" className="space-y-3" aria-label="Memuat susunan halaman">
    <div aria-hidden="true" data-skeleton className="h-7 w-48 rounded-sm bg-maroon/10" />
    <div aria-hidden="true" className="divide-y divide-line overflow-hidden rounded-md border border-line bg-white">
      {[108, 100, 90, 74, 76].map((height, index) => (
        <div data-skeleton key={height} className="flex items-center gap-3 px-5" style={{ minHeight: height }}>
          <span className={cn("h-3 rounded-sm bg-maroon/10", index % 2 ? "w-1/3" : "w-1/2")} />
        </div>
      ))}
    </div>
  </div>;
}

function PageCanvas({ value, onChange, onEdit }) {
  const list = useRef(null);
  const frame = useRef(null);
  const [announcement, announce] = useState("");
  useLayoutEffect(() => {
    if (!frame.current) return;
    const animation = Flip.from(frame.current, { duration: 0.27, ease: "power2.out" });
    frame.current = null;
    return () => animation.kill();
  }, [value.blocks]);

  function move(index, delta) {
    if (!prefersReducedMotion()) frame.current = Flip.getState(list.current.querySelectorAll("[data-slice]"));
    const block = value.blocks[index];
    onChange(moved(value.blocks, index, index + delta));
    announce(`${BLOCKS[block.id]} di posisi ${index + delta + 1}.`);
  }

  return (
    <section aria-labelledby="layanan-outline">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 id="layanan-outline" className="font-serif text-2xl text-navy">Susunan halaman</h2>
        <span className="text-xs text-navy/70">{value.blocks.filter(({ visible }) => visible).length} dari {value.blocks.length} blok tampil</span>
      </div>
      <ol ref={list} className={styles.canvas}>
        {value.blocks.map(({ id, visible }, index) => (
          <li key={id} data-slice data-flip-id={id} className={styles.row}>
            <button type="button" id={"edit-" + id} onClick={() => onEdit(id)}
              className={styles.slice} data-block={id} data-visible={visible} aria-label={`Sunting ${BLOCKS[id]}`}>
              <span className={styles.sliceType}>{BLOCKS[id]}</span>
              <span className={styles.sliceTitle}>{value.copy[id].judul.filter(Boolean).join(" ")}</span>
            </button>
            <div className={styles.blockTools}>
              <button type="button" aria-pressed={visible} aria-label={`${visible ? "Sembunyikan" : "Tampilkan"} ${BLOCKS[id]}`}
                className={styles.visibility} onClick={() => onChange(value.blocks.map((item) => item.id === id ? { ...item, visible: !visible } : item))}>
                <span aria-hidden className={styles.visibilityDot} />{visible ? "Tampil" : "Tersembunyi"}
              </button>
              <OrderButtons label={BLOCKS[id]} index={index} count={value.blocks.length} onMove={(delta) => move(index, delta)} />
            </div>
          </li>
        ))}
      </ol>
      <span className="sr-only" role="status">{announcement}</span>
    </section>
  );
}

function Preview({ revision, onClose, onRestoreFocus }) {
  const [mobile, setMobile] = useState(false);
  const [status, setStatus] = useState("loading");
  useEffect(() => {
    if (status !== "loading") return;
    const timer = setTimeout(() => setStatus("slow"), 12_000);
    return () => clearTimeout(timer);
  }, [status]);
  const href = PREVIEW + "?revisi=" + encodeURIComponent(revision);
  return <Modal open onOpenChange={(open) => !open && onClose()}>
    <ModalContent onCloseAutoFocus={(event) => { event.preventDefault(); onRestoreFocus(); }}
      className="flex h-[93dvh] w-[min(98vw,88rem)] max-w-none flex-col overflow-hidden border-line bg-cream p-0">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line px-4 pb-3 pt-4 pr-14 sm:px-6 sm:pr-14">
        <ModalTitle>Pratinjau draf</ModalTitle>
        <ModalDescription className="sr-only">Uji tampilan halaman di desktop dan ponsel.</ModalDescription>
        <div className="flex gap-1.5">
          {[["Desktop", false], ["Ponsel", true]].map(([label, phone]) => (
            <Button key={label} type="button" size="sm" variant={phone === mobile ? "navy" : "ghost"} aria-pressed={phone === mobile}
              onClick={() => setMobile(phone)}>{label}</Button>
          ))}
        </div>
      </header>
      {status !== "ready" && <div role="status" className="px-4 py-2 text-sm text-navy sm:px-6">
        {status === "slow" ? <a className="underline underline-offset-4" href={href} target="_blank" rel="noreferrer">Buka pratinjau di tab baru</a> : "Memuat pratinjau…"}
      </div>}
      <div className="flex min-h-0 flex-1 justify-center overflow-hidden bg-navy/8 px-1 pt-2 sm:px-3">
        <iframe title="Draf halaman Layanan Akademik" sandbox="allow-scripts allow-same-origin"
          src={href} onLoad={() => setStatus("ready")}
          className={cn("h-full max-w-full flex-1 border border-line bg-white", mobile && "max-w-[390px]")} />
      </div>
    </ModalContent>
  </Modal>;
}

function editorialIssue(value) {
  const publicItems = value.services.filter(({ hidden, category }) => !hidden && value.categories.some((item) => item.key === category && !item.hidden));
  if (value.notice.visible && value.notice.action === "apply" && value.notice.service && !publicItems.some(({ key }) => key === value.notice.service)) {
    return "Layanan tujuan banner tersembunyi. Tombol akan membuka pilihan layanan yang tersedia.";
  }
  const similar = findRedundancy([
    { path: "intro", label: "Pengantar", text: value.intro.body },
    ...(value.notice.visible ? [{ path: "notice", label: "Banner", text: value.notice.body }] : []),
    ...value.faq.filter((item) => !item.hidden).map((item) => ({ path: "faq." + item.key, label: item.q, text: item.a })),
    ...publicItems.map((service) => ({ path: "services." + service.key, label: service.title, text: service.lead })),
    ...value.links.map((item, index) => ({ path: "links." + index, label: item.title, text: item.kicker })),
  ]).find((item) => item.a.path !== item.b.path && item.a.label && item.b.label);
  if (similar) return `“${similar.a.label}” dan “${similar.b.label}” memuat kalimat serupa.`;
  const links = value.links.map(({ href }) => href.trim()).filter(Boolean);
  if (new Set(links).size < links.length) return "Ada tautan bantuan dengan tujuan yang sama.";
  return "";
}

const CONFIRM = {
  publish: ["Terbitkan draf?", "Pengaturan dalam draf akan digunakan pada halaman publik.", "Terbitkan"],
  discard: ["Buang draf?", "Isi editor akan dikembalikan ke versi terakhir yang terbit.", "Buang draf"],
  reload: ["Muat versi terbaru?", "Perubahan di layar akan diganti dengan isi yang tersimpan di server.", "Muat ulang"],
  leave: ["Keluar dari editor?", "Simpan draf jika ingin melanjutkan perubahan ini nanti.", "Keluar"],
};

export function LayananWorkspace() {
  const toast = useToast();
  const router = useRouter();
  const reduced = useReducedMotion();
  const heading = useRef(null);
  const restore = useRef(null);
  const previewTrigger = useRef(null);
  const confirmTrigger = useRef(null);
  const dockStatus = useRef(null);
  const output = useRef(null);
  const stampTimer = useRef(null);
  const [snapshot, setSnapshot] = useState(null);
  const [value, setValue] = useState(null);
  const [block, setBlock] = useState("");
  const [pane, setPane] = useState("");
  const [pending, setPending] = useState("load");
  const [issue, setIssue] = useState(null);
  const [conflict, setConflict] = useState(false);
  const [preview, setPreview] = useState("");
  const [confirm, setConfirm] = useState("");
  const [destination, setDestination] = useState("");
  const [stamp, setStamp] = useState(false);
  const dirty = value && JSON.stringify(value) !== JSON.stringify(snapshot.value);
  const warning = useMemo(() => value && editorialIssue(value), [value]);

  function apply(data) {
    setSnapshot(data);
    setValue(data.value);
    setConflict(false);
  }

  async function load(signal) {
    setPending("load");
    setIssue(null);
    try {
      apply(await request("GET", undefined, signal));
      setConfirm("");
    } catch (error) {
      if (!signal?.aborted) setIssue({ message: error.message });
    } finally {
      if (!signal?.aborted) setPending("");
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => {
      controller.abort();
      clearTimeout(stampTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const guard = (event) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);

  useEffect(() => {
    if (block) heading.current?.focus();
    else if (restore.current) document.getElementById(restore.current)?.focus({ preventScroll: true });
  }, [block]);

  useEffect(() => {
    if (!issue?.path) return;
    const field = Array.from(output.current?.querySelectorAll("[data-field]") ?? []).find((element) => element.dataset.field === issue.path);
    field?.querySelector("input, select, textarea, button")?.focus();
  }, [issue, block, pane]);

  const update = (name, next) => setValue((current) => ({ ...current, [name]: next }));
  function edit(id, nextPane = firstPane(id)) {
    restore.current = id === "pengaturan" ? "layanan-settings" : "edit-" + id;
    setBlock(id);
    setPane(nextPane);
  }

  function confirmAction(action, event) {
    confirmTrigger.current = event.currentTarget;
    setConfirm(action);
  }

  function leave(href, event) {
    if (!dirty) return;
    event.preventDefault();
    confirmTrigger.current = document.activeElement;
    setDestination(href);
    setConfirm("leave");
  }

  function confirmChange() {
    if (confirm === "leave") {
      setConfirm("");
      router.push(destination);
    } else if (confirm === "reload") {
      load();
    } else {
      save(confirm);
    }
  }

  async function save(action) {
    if (!snapshot || pending || conflict) return;
    setPending(action);
    setIssue(null);
    try {
      if (action === "preview" && !dirty) {
        setPreview(snapshot.revision);
        return;
      }
      if (action === "discard" && !snapshot.draftAt) {
        setValue(snapshot.value);
        setConfirm("");
        return;
      }
      const method = { save: "PUT", preview: "PUT", publish: "POST", discard: "DELETE" }[action];
      const data = await request(method, { revision: snapshot.revision, ...(method === "PUT" && { value }) });
      apply(data);
      setConfirm("");
      if (action === "preview") setPreview(data.revision);
      if (action === "save") toast.success("Draf tersimpan", { appearance: "layanan" });
      if (action === "publish") {
        toast.success("Halaman publik diperbarui", { appearance: "layanan" });
        if (!reduced) {
          setStamp(true);
          clearTimeout(stampTimer.current);
          stampTimer.current = setTimeout(() => setStamp(false), 2600);
        }
      }
    } catch (error) {
      setConfirm("");
      if (error.status === 409) setConflict(true);
      setIssue({ message: error.message, path: error.path });
      const location = locateField(error.path);
      if (location) edit(...location);
    } finally {
      setPending("");
    }
  }

  const statusText = dirty ? "Perubahan belum disimpan" : snapshot?.draftAt ? "Draf · " + fmtStamp(snapshot.draftAt)
    : snapshot?.publishedAt ? "Terbit · " + fmtStamp(snapshot.publishedAt) : "Konten awal";
  const canPreview = Boolean(snapshot?.draftAt || dirty);
  const canPublish = Boolean(snapshot?.draftAt && !dirty && !conflict);
  const [confirmTitle, confirmDescription, confirmLabel] = CONFIRM[confirm] ?? [];

  return <div className={cn("kampus", styles.shell)}>
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link href="/admin/dashboard" prefetch={false} onNavigate={(event) => leave("/admin/dashboard", event)} className={styles.textLink}>Dasbor admin</Link>
        <nav aria-label="Tautan Layanan Akademik" className="flex flex-wrap gap-x-4 gap-y-2">
          <Link href="/admin/layanan" prefetch={false} onNavigate={(event) => leave("/admin/layanan", event)} className={styles.textLink}>Kotak masuk</Link>
          <a href={LIVE} rel="noreferrer" target="_blank" className={cn(styles.textLink, "inline-flex items-center gap-1.5")}>
            Halaman publik <LordIcon name="arrow-right" size={16} trigger="hover" colors="primary:#6e1423,secondary:#c9a227" />
          </a>
        </nav>
      </div>
    </header>

    <main className={styles.main} aria-busy={Boolean(pending)}>
      <div className={styles.titleRow}>
        <h1 className={styles.title}>Layanan Akademik</h1>
        {snapshot && !block && <Button type="button" id="layanan-settings" variant="outline-navy" onClick={() => edit("pengaturan")}>Pengaturan halaman</Button>}
      </div>
      {issue && <Banner variant={conflict ? "warning" : "danger"} title={issue.message} className={styles.banner}
        action={(conflict || !snapshot) && <Button size="sm" type="button" variant="outline-navy" disabled={Boolean(pending)}
          onClick={(event) => dirty ? confirmAction("reload", event) : load()}>{conflict ? "Muat versi terbaru" : "Coba lagi"}</Button>} />}
      {warning && !issue && <Banner variant="warning" title="Periksa sebelum terbit" className={styles.banner}>{warning}</Banner>}
      {!snapshot && !issue && <LoadingCanvas />}
      {snapshot && <div ref={output}>
        {block ? <section aria-labelledby="layanan-editor-heading" className={styles.editor}>
          <div className={styles.editorHeading}>
            <button type="button" className={styles.textLink} onClick={() => setBlock("")}>Kembali ke susunan</button>
            <h2 ref={heading} tabIndex={-1} id="layanan-editor-heading" className="mt-2 font-serif text-3xl leading-tight text-navy">{editorTitle(block)}</h2>
          </div>
          <fieldset disabled={Boolean(pending)} className="min-w-0">
            <legend className="sr-only">{editorTitle(block)}</legend>
            <BlockEditor key={block} block={block} pane={pane} onPane={setPane} value={value} update={update}
              publishedKeys={snapshot.publishedKeys} errorPath={issue?.path} />
          </fieldset>
        </section> : <PageCanvas value={value} onChange={(blocks) => update("blocks", blocks)} onEdit={edit} />}
      </div>}
    </main>

    {snapshot && <footer className={styles.dock}>
      <div className={styles.dockInner}>
        <span ref={dockStatus} tabIndex={-1} className={styles.dockStatus} role="status">
          <span aria-hidden className={styles.dockDot} data-dirty={Boolean(dirty)} />{statusText}
          {stamp && <span className={styles.stamp} aria-hidden><LottieIllustration src="/lottie/stamp.json" loop={false} /></span>}
        </span>
        <div className={styles.actions}>
          {(snapshot.draftAt || dirty) && <Button variant="ghost" size="sm" type="button" disabled={Boolean(pending) || conflict}
            onClick={(event) => confirmAction("discard", event)} className={styles.discard}>Buang draf</Button>}
          <Button variant="outline-navy" size="sm" type="button" disabled={!dirty || Boolean(pending) || conflict}
            loading={pending === "save"} onClick={() => save("save")}>Simpan draf</Button>
          <Button ref={previewTrigger} variant="outline-navy" size="sm" type="button" disabled={!canPreview || Boolean(pending) || conflict}
            loading={pending === "preview"} onClick={() => save("preview")}>Pratinjau</Button>
          <Button variant="maroon" size="sm" type="button" disabled={!canPublish || Boolean(pending)}
            loading={pending === "publish"} onClick={(event) => confirmAction("publish", event)}>Terbitkan</Button>
        </div>
      </div>
    </footer>}
    {preview && <Preview revision={preview} onClose={() => setPreview("")} onRestoreFocus={() => previewTrigger.current?.focus()} />}
    <ConfirmModal open={Boolean(confirm)} onOpenChange={(open) => !open && !pending && setConfirm("")} loading={Boolean(pending)}
      title={confirmTitle} description={confirmDescription} confirmLabel={confirmLabel}
      destructive={confirm === "discard"} onConfirm={confirmChange}
      onCloseAutoFocus={(event) => {
        const target = confirmTrigger.current;
        event.preventDefault();
        if (target?.isConnected && !target.disabled) target.focus();
        else dockStatus.current?.focus();
      }} />
  </div>;
}
