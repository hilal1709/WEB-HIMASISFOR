"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { animate } from "animejs";
import { Spotlight } from "@/components/aceternity/spotlight";
import { KontakView } from "@/components/kontak/kontak-view";
import { LottieIllustration } from "@/components/media/lottie-illustration";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { ConfirmModal, Modal, ModalContent, ModalDescription, ModalTitle } from "@/components/ui/modal";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { BLOCKS, resolveKontak } from "@/lib/kontak-cms/schema";
import { prefersReducedMotion } from "@/lib/motion";
import { Flip } from "@/lib/scroll";
import { cn } from "@/lib/utils";
import { EDITOR_PANELS, fieldPanel, moveItem, PanelFields, updateField } from "./fields";
import styles from "./workspace.module.css";

const ENDPOINT = "/api/kontak-cms";
const WIB = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

const CONFIRMATION = {
  publish: { title: "Terbitkan Kontak?", description: "Draf tersimpan akan tampil di halaman publik dan menjadi sumber daftar meja di FAQ.", label: "Terbitkan" },
  discard: { title: "Buang draf Kontak?", description: "Editor akan kembali ke versi yang dibaca pengunjung.", label: "Buang draf" },
  reload: { title: "Muat versi dari server?", description: "Isian lokal akan diganti oleh revisi terbaru dari server.", label: "Muat versi terbaru" },
  leave: { title: "Keluar dari Editor Kontak?", description: "Simpan draf untuk melanjutkan perubahan ini di sesi berikutnya.", label: "Keluar dari editor" },
};

async function request(method, body, signal) {
  const response = await fetch(ENDPOINT, {
    method, signal, cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) {
    const error = new Error(result?.error ?? "Koneksi ke editor Kontak bermasalah. Coba lagi.");
    error.status = response.status;
    error.path = result?.path;
    throw error;
  }
  return result.data;
}

function LoadingCanvas() {
  const frame = useRef(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const pulse = animate(frame.current.querySelectorAll("span"), {
      opacity: [0.55, 1], duration: 840, alternate: true, loop: true, delay: (_, index) => index * 100,
    });
    return () => pulse.revert();
  }, []);
  return (
    <div ref={frame} className={styles.loading} role="status" aria-label="Memuat Kontak">
      <span /><span /><span /><span />
    </div>
  );
}

function BlockTools({ name, index, count, hidden, disabled, onEdit, onMove, onToggle }) {
  return (
    <div className={styles.blockTools}>
      <Button type="button" variant="outline-navy" size="sm" className={styles.smallAction} disabled={disabled} onClick={onEdit} data-kontak-edit aria-label={`Sunting ${name.toLowerCase()}`}>
        Sunting
      </Button>
      <Popover>
        <PopoverTrigger asChild>
          <Button type="button" variant="ghost" size="sm" className={styles.blockMenu} disabled={disabled} aria-label={`Atur ${name.toLowerCase()}`}>
            <svg viewBox="0 0 18 18" aria-hidden className="size-[18px]" fill="currentColor">
              <circle cx="4" cy="9" r="1.2" /><circle cx="9" cy="9" r="1.2" /><circle cx="14" cy="9" r="1.2" />
            </svg>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="z-[80] grid w-48 gap-1 border-line bg-white p-1.5">
          <PopoverClose asChild><Button type="button" variant="ghost" className="justify-start" disabled={index === 0} onClick={() => onMove(-1)}>Pindah ke atas</Button></PopoverClose>
          <PopoverClose asChild><Button type="button" variant="ghost" className="justify-start" disabled={index === count - 1} onClick={() => onMove(1)}>Pindah ke bawah</Button></PopoverClose>
          <PopoverClose asChild><Button type="button" variant="ghost" className="justify-start text-maroon" onClick={onToggle}>{hidden ? "Tampilkan bagian" : "Sembunyikan bagian"}</Button></PopoverClose>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export function KontakWorkspace() {
  const toast = useToast();
  const router = useRouter();
  const canvas = useRef(null);
  const flip = useRef(null);
  const activeRequest = useRef(false);
  const focusBack = useRef(null);
  const [snapshot, setSnapshot] = useState(null);
  const [value, setValue] = useState(null);
  const [busy, setBusy] = useState("load");
  const [issue, setIssue] = useState(null);
  const [editor, setEditor] = useState(null);
  const [selection, setSelection] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const dirty = value !== snapshot?.value && Boolean(value);
  const data = useMemo(() => value && snapshot ? resolveKontak(value, snapshot.linked) : null, [value, snapshot]);

  const accept = useCallback((next) => {
    setSnapshot(next);
    setValue(next.value);
  }, []);

  const load = useCallback(async (signal) => {
    setBusy("load");
    try {
      const next = await request("GET", null, signal);
      if (signal?.aborted) return;
      accept(next);
      setIssue(null);
      setConfirmation(null);
    } catch (error) {
      if (!signal?.aborted) {
        setConfirmation(null);
        setIssue({ kind: "load", message: error.message });
      }
    } finally {
      if (!signal?.aborted) setBusy("");
    }
  }, [accept]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useLayoutEffect(() => {
    if (!flip.current) return;
    const animation = Flip.from(flip.current, { duration: 0.3, ease: "power2.out", scale: true });
    flip.current = null;
    return () => animation.kill();
  }, [value?.layout]);

  const change = (path, next) => {
    if (activeRequest.current || busy) return;
    setValue((current) => updateField(current, path.split("."), next));
    setIssue((current) => current?.kind === "validation" ? null : current);
  };

  const moveBlock = (index, offset) => {
    if (busy) return;
    if (!prefersReducedMotion()) flip.current = Flip.getState(canvas.current.querySelectorAll("[data-kontak-block]"));
    change("layout", moveItem(value.layout, index, offset));
  };

  const openEditor = (area, trigger) => {
    focusBack.current = trigger;
    setSelection(area === "halaman" ? "" : area);
    setEditor({ area, panel: EDITOR_PANELS[area][0][0] });
  };

  const jump = (key) => {
    setSelection(key);
    canvas.current?.querySelector(`[data-kontak-block="${key}"]`)?.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start",
    });
  };

  const restoreFocus = (event) => {
    event.preventDefault();
    const trigger = focusBack.current;
    requestAnimationFrame(() => {
      if (!document.querySelector('[role="dialog"]')) {
        (trigger?.isConnected && !trigger.disabled ? trigger : document.getElementById("editor-kontak-title"))?.focus({ preventScroll: true });
      }
    });
  };

  const mutate = async (method) => {
    if (activeRequest.current || busy || !snapshot) return;
    activeRequest.current = true;
    setBusy(method);
    setIssue(null);
    try {
      const next = method === "DELETE" && !snapshot.draftAt ? snapshot :
        await request(method, { revision: snapshot.revision, ...(method === "PUT" ? { value } : {}) });
      accept(next);
      setConfirmation(null);
      const title = { PUT: "Draf tersimpan", POST: "Kontak diterbitkan", DELETE: "Draf dibuang" }[method];
      toast.success(title, {
        appearance: "kontak",
        decoration: method === "POST" ? <LottieIllustration src="/lottie/stamp-dark.json" loop={false} className="size-9" /> : undefined,
      });
    } catch (error) {
      setConfirmation(null);
      if (error.status === 409) {
        setIssue({ kind: "conflict", message: error.message });
      } else if (error.status === 422 && error.path && fieldPanel(error.path)) {
        const target = fieldPanel(error.path);
        focusBack.current = canvas.current?.querySelector(`[data-kontak-block="${target.area}"] [data-kontak-edit]`) ?? focusBack.current;
        setIssue({ kind: "validation", message: error.message, path: error.path });
        setSelection(target.area);
        setEditor(target);
      } else {
        toast.error(error.message, { appearance: "kontak" });
      }
    } finally {
      activeRequest.current = false;
      setBusy("");
    }
  };

  const confirm = CONFIRMATION[confirmation];
  const ask = (kind, event) => {
    focusBack.current = event?.currentTarget ?? null;
    setConfirmation(kind);
  };
  const pages = EDITOR_PANELS[editor?.area];
  const validation = issue?.kind === "validation" ? issue : undefined;
  const stamp = !dirty && (snapshot?.draftAt || snapshot?.publishedAt);
  const status = busy === "load" ? "Memuat" : dirty ? "Perubahan belum disimpan" : snapshot?.draftAt ? "Draf" : snapshot?.publishedAt ? "Terbit" : snapshot ? "Konten awal" : "Pemuatan gagal";
  const previewUrl = snapshot && `/admin/kontak/pratinjau?revisi=${encodeURIComponent(snapshot.revision)}`;

  return (
    <div className={styles.workspace}>
      <header className={styles.header}>
        <div className={styles.bar}>
          <div className={styles.identity}>
            <Link href="/admin/dashboard" className={styles.back} aria-label="Kembali ke Dashboard" onClick={(event) => {
              if (!dirty || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              ask("leave", event);
            }}>
              <svg viewBox="0 0 20 20" aria-hidden className="size-5" fill="none"><path d="M16 10H4m0 0 5-5m-5 5 5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </Link>
            <div>
              <h1 id="editor-kontak-title" tabIndex={-1}>Editor Kontak</h1>
              <p className={styles.status} role="status"><span data-dirty={dirty} />{status}{stamp && <time dateTime={stamp}>{WIB.format(new Date(stamp))} WIB</time>}</p>
            </div>
          </div>
          <div className={styles.actions}>
            <Button type="button" variant="outline-navy" className={styles.secondary} disabled={!dirty || Boolean(busy) || issue?.kind === "conflict"} loading={busy === "PUT"} onClick={() => mutate("PUT")}>Simpan draf</Button>
            {previewUrl && !dirty && !busy ? (
              <Button asChild variant="outline-navy" className={styles.secondary}><Link href={previewUrl} target="_blank" rel="noopener noreferrer">Pratinjau</Link></Button>
            ) : <Button type="button" variant="outline-navy" className={styles.secondary} disabled>Pratinjau</Button>}
            <Button type="button" variant="maroon" className={styles.publish} disabled={!snapshot?.draftAt || dirty || Boolean(busy) || issue?.kind === "conflict"} onClick={(event) => ask("publish", event)}>Terbitkan</Button>
          </div>
        </div>
        {data && <div className={styles.canvasBar}>
          <select aria-label="Lompat ke bagian" className={styles.select} value="" onChange={(event) => jump(event.target.value)}>
            <option value="" disabled>Lompat ke bagian</option>
            {value.layout.map(({ key, hidden }) => <option key={key} value={key}>{BLOCKS[key]}{hidden ? " · disembunyikan" : ""}</option>)}
          </select>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="ghost" className={styles.smallAction} disabled={Boolean(busy)} onClick={(event) => openEditor("halaman", event.currentTarget)}>Pengaturan halaman</Button>
            <Popover>
              <PopoverTrigger asChild><Button type="button" variant="ghost" className={styles.smallAction}>Tindakan</Button></PopoverTrigger>
              <PopoverContent align="end" className="z-[80] grid w-52 gap-1 border-line bg-white p-1.5">
                <Button asChild variant="ghost" className="justify-start"><Link href="/kontak" target="_blank" rel="noopener noreferrer">Buka halaman publik</Link></Button>
                <PopoverClose asChild><Button type="button" variant="ghost" className="justify-start text-maroon" disabled={(!dirty && !snapshot.draftAt) || Boolean(busy) || issue?.kind === "conflict"} onClick={(event) => ask("discard", event)}>Buang draf</Button></PopoverClose>
              </PopoverContent>
            </Popover>
          </div>
        </div>}
      </header>

      <main className={styles.main}>
        {issue?.kind === "load" && <Banner variant="danger" title={issue.message} className={styles.notice} action={
          <Button type="button" variant="outline-navy" size="sm" disabled={busy === "load"} onClick={() => load()}>Coba lagi</Button>
        } />}
        {issue?.kind === "conflict" && <Banner variant="warning" title={issue.message} className={styles.notice} action={
          <Button type="button" variant="outline-navy" size="sm" disabled={Boolean(busy)} onClick={(event) => dirty ? ask("reload", event) : load()}>Muat versi terbaru</Button>
        } />}
        {data ? (
          <div ref={canvas} className={cn("kampus", styles.canvas)}>
            <KontakView data={data} preview decorate={(block, index, content) => (
              <div key={block.key} data-kontak-block={block.key} data-active={selection === block.key} className={styles.block}>
                <div className={styles.annotation}>
                  {selection === block.key && <Spotlight fill="var(--gold)" className="-left-8 -top-[140px] opacity-60 motion-reduce:hidden" />}
                  <span className={styles.blockTitle}>{BLOCKS[block.key]}{block.hidden && <small>Disembunyikan</small>}</span>
                  <div className="relative">
                    <BlockTools name={BLOCKS[block.key]} hidden={block.hidden} index={index} count={value.layout.length} disabled={Boolean(busy)}
                      onEdit={(event) => openEditor(block.key, event.currentTarget)}
                      onToggle={() => change(`layout.${index}.hidden`, !block.hidden)}
                      onMove={(offset) => moveBlock(index, offset)} />
                  </div>
                </div>
                {content}
              </div>
            )} />
          </div>
        ) : !issue && <LoadingCanvas />}
      </main>

      <Modal open={Boolean(editor)} onOpenChange={(open) => !open && setEditor(null)}>
        {editor && <ModalContent className={cn(styles.dialog, "motion-reduce:animate-none")} onCloseAutoFocus={restoreFocus} onOpenAutoFocus={(event) => {
          const field = validation && document.querySelector(`[data-kontak-field="${validation.path}"]`);
          if (field) { event.preventDefault(); field.focus(); }
        }}>
          <div className={styles.dialogHead}>
            <ModalTitle>{editor.area === "halaman" ? "Pengaturan halaman" : BLOCKS[editor.area]}</ModalTitle>
            <ModalDescription className="sr-only">Sunting konten Kontak dan periksa hasilnya di kanvas.</ModalDescription>
          </div>
          <Tabs value={editor.panel} onValueChange={(panel) => setEditor((current) => ({ ...current, panel }))} className={styles.editorTabs}>
            <TabsList aria-label="Pengaturan bagian" className={styles.tabStrip}>
              {pages.map(([id, label]) => <TabsTrigger key={id} value={id} className={styles.tab}>{label}</TabsTrigger>)}
            </TabsList>
            <TabsContent value={editor.panel} key={editor.panel} className={styles.dialogBody}>
              {validation && <div id="kontak-validation"><Banner variant="danger" title={validation.message} className="border-l" /></div>}
              <PanelFields panel={editor.panel} value={value} linked={snapshot.linked} change={change} error={validation} />
            </TabsContent>
          </Tabs>
          <div className={styles.dialogFoot}><Button type="button" variant="maroon" onClick={() => setEditor(null)}>Selesai</Button></div>
        </ModalContent>}
      </Modal>

      {confirm && <ConfirmModal open onOpenChange={(open) => { if (!open && !busy) setConfirmation(null); }}
        title={confirm.title} description={confirm.description} confirmLabel={confirm.label} onCloseAutoFocus={restoreFocus}
        destructive={confirmation === "discard"} loading={Boolean(busy)}
        onConfirm={() => {
          if (confirmation === "leave") router.push("/admin/dashboard");
          else if (confirmation === "reload") load();
          else mutate(confirmation === "publish" ? "POST" : "DELETE");
        }} />}
    </div>
  );
}
