"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { animate, stagger } from "animejs";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { ConfirmModal, Modal, ModalContent, ModalDescription, ModalTitle } from "@/components/ui/modal";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { PageEditor } from "./page-editor";
import { ProgramEditor } from "./program-editor";
import styles from "./workspace.module.css";

const endpoint = "/api/beasiswa-cms";
const methods = { save: "PUT", publish: "POST", discard: "DELETE" };
const stamp = (value) => new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

function Loading() {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current || prefersReducedMotion()) return;
    const animation = animate(ref.current.querySelectorAll("[data-line]"), { opacity: [0.4, 0.9], duration: 520, alternate: true, loop: true, delay: stagger(85), ease: "inOutSine" });
    return () => animation.revert();
  }, []);
  return <div ref={ref} role="status" aria-label="Memuat CMS Beasiswa" className="space-y-5 border border-line bg-white p-7">
    <span data-line className="block h-5 w-48 max-w-full rounded-sm bg-cream-2" />
    <span data-line className="block h-14 w-full rounded-sm bg-cream-2" />
    <span data-line className="block h-9 w-3/4 rounded-sm bg-cream-2" />
  </div>;
}

export function BeasiswaWorkspace({ initialTab, initialPanel, initialProgram }) {
  const toast = useToast();
  const [snapshot, setSnapshot] = useState(null);
  const [value, setValue] = useState(null);
  const [tab, setTab] = useState(initialTab);
  const [pending, setPending] = useState("load");
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [preview, setPreview] = useState("");
  const [compact, setCompact] = useState(false);
  const dirty = value && JSON.stringify(value) !== JSON.stringify(snapshot?.value);

  const accept = (data) => { setSnapshot(data); setValue(data.value); };
  const load = useCallback(async (signal) => {
    setPending("load");
    setError("");
    try {
      const response = await fetch(endpoint, { cache: "no-store", signal });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.error || "CMS gagal dimuat.");
      accept(json.data);
      setConflict(false);
    } catch (failure) {
      if (failure.name !== "AbortError") setError(failure.message || "CMS gagal dimuat.");
    } finally {
      if (!signal?.aborted) setPending("");
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useEffect(() => {
    if (!dirty) return;
    const protect = (event) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [dirty]);

  async function run(action) {
    if (!snapshot || pending || conflict) return;
    setPending(action);
    setError("");
    const write = async (step, revision) => {
      const response = await fetch(endpoint, {
        method: methods[step], headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revision, ...(step === "save" ? { value } : {}) }),
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        if (response.status === 409) setConflict(true);
        throw new Error(json.error || "Perubahan gagal diproses.");
      }
      accept(json.data);
      return json.data;
    };
    try {
      let current = snapshot;
      if (action === "save" || (["preview", "publish"].includes(action) && (dirty || !current.draftAt))) current = await write("save", current.revision);
      if (action === "preview") {
        setCompact(window.matchMedia("(max-width: 639px)").matches);
        setPreview(current.revision);
      } else {
        if (action !== "save") await write(action, current.revision);
        toast.success({ save: "Draf disimpan", publish: "Halaman beasiswa diterbitkan", discard: "Draf dibuang" }[action], { appearance: "beasiswa" });
      }
    } catch (failure) {
      setError(failure.message || "Perubahan gagal diproses. Coba lagi.");
    } finally {
      setConfirm("");
      setPending("");
    }
  }

  return (
    <div className={cn(styles.workspace, "mx-auto max-w-[90rem] space-y-5") }>
      <header className={styles.publication}>
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0">
            <h1 className="font-serif text-4xl leading-none text-maroon sm:text-5xl">Beasiswa</h1>
            <p className="mt-3 text-sm text-navy/75" aria-live="polite">
              {dirty ? "Perubahan belum disimpan" : snapshot?.draftAt ? `Draf disimpan ${stamp(snapshot.draftAt)} WIB` : snapshot?.publishedAt ? `Terbit ${stamp(snapshot.publishedAt)} WIB` : "Konfigurasi halaman dan pendaftaran"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline-navy" disabled={!value || Boolean(pending) || conflict} loading={pending === "preview"} onClick={() => run("preview")}>Pratinjau</Button>
            <Button type="button" variant="outline-navy" disabled={!dirty || Boolean(pending) || conflict} loading={pending === "save"} onClick={() => run("save")}>Simpan draf</Button>
            <Button type="button" variant="maroon" disabled={!value || (!dirty && !snapshot?.draftAt) || Boolean(pending) || conflict} loading={pending === "publish"} onClick={() => setConfirm("publish")}>Terbitkan</Button>
          </div>
        </div>
      </header>

      {error && <Banner variant={conflict ? "warning" : "danger"} className="border-l" action={(!value || conflict) && <Button type="button" size="sm" variant="outline-navy" disabled={Boolean(pending)} onClick={() => dirty ? setConfirm("reload") : load()}>Muat ulang</Button>}>{error}</Banner>}
      {!value && pending === "load" && <Loading />}
      {value && <Tabs className="min-w-0" value={tab} onValueChange={setTab}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line">
          <TabsList aria-label="CMS Beasiswa" className={cn(styles.tabs, "border-b-0")}>
            <TabsTrigger value="halaman" className={styles.tab}>Halaman</TabsTrigger>
            <TabsTrigger value="program" className={styles.tab}>Program</TabsTrigger>
          </TabsList>
          <div className="flex min-h-10 flex-wrap items-center gap-x-4 gap-y-1 pb-1 text-sm font-semibold">
            <Link href="/admin/scholarship-applications" className="u-gold text-maroon">Pendaftar</Link>
            {(dirty || snapshot.draftAt) && <button type="button" disabled={Boolean(pending) || conflict} className="text-navy/75 enabled:hover:text-maroon disabled:opacity-60" onClick={() => setConfirm("discard")}>Buang draf</button>}
          </div>
        </div>
        <fieldset disabled={Boolean(pending) || conflict} className="mt-5 min-w-0">
          <TabsContent value="halaman"><PageEditor value={value} onChange={setValue} /></TabsContent>
          <TabsContent value="program"><ProgramEditor value={value} onChange={setValue} publishedIds={snapshot.publishedIds} initialPanel={initialPanel} initialProgram={initialProgram} /></TabsContent>
        </fieldset>
      </Tabs>}

      <ConfirmModal open={Boolean(confirm)} onOpenChange={(open) => !open && !pending && setConfirm("")}
        title={confirm === "publish" ? "Terbitkan perubahan?" : confirm === "reload" ? "Muat versi terbaru?" : "Buang draf?"}
        description={confirm === "publish" ? "Konten dan formulir draf akan tampil di halaman publik." : confirm === "reload" ? "Perubahan yang belum disimpan akan hilang." : "Editor akan kembali ke versi terakhir yang tampil."}
        confirmLabel={confirm === "publish" ? "Terbitkan" : confirm === "reload" ? "Muat ulang" : "Buang draf"} destructive={confirm !== "publish"} loading={Boolean(pending)}
        onConfirm={() => { if (confirm === "reload") { setConfirm(""); load(); } else run(confirm); }} />

      <Modal open={Boolean(preview)} onOpenChange={(open) => !open && setPreview("")}>
        <ModalContent className="flex h-[92dvh] w-[calc(100%-1rem)] max-w-[86rem] flex-col gap-2 border-gold/50 bg-cream p-3 sm:p-5 motion-reduce:animate-none">
          <header className="flex flex-wrap items-end justify-between gap-3 pr-10">
            <div><ModalTitle>Pratinjau beasiswa</ModalTitle><ModalDescription>Isian formulir di sini hanya untuk simulasi.</ModalDescription></div>
            <div className="flex gap-1" aria-label="Ukuran pratinjau" role="group">
              <Button type="button" size="sm" variant={!compact ? "maroon" : "outline-navy"} aria-pressed={!compact} onClick={() => setCompact(false)}>Desktop</Button>
              <Button type="button" size="sm" variant={compact ? "maroon" : "outline-navy"} aria-pressed={compact} onClick={() => setCompact(true)}>Ponsel</Button>
            </div>
          </header>
          {preview && <iframe title="Draf halaman beasiswa" src={`/admin/beasiswa/pratinjau?revisi=${encodeURIComponent(preview)}`}
            sandbox="allow-same-origin allow-scripts allow-forms allow-popups" className={cn("mx-auto w-full min-h-0 flex-1 border border-line bg-white", compact && "max-w-[390px]")} />}
        </ModalContent>
      </Modal>
    </div>
  );
}
