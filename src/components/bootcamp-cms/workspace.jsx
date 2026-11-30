"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { animate } from "animejs";
import { gsap } from "@/lib/scroll";
import { prefersReducedMotion } from "@/lib/motion";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";
import { Skeleton } from "@/components/ui/loader";
import { ConfirmModal, Modal, ModalContent, ModalDescription, ModalTitle } from "@/components/ui/modal";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { SpotlightCard } from "@/components/aceternity/spotlight-card";
import { LottieIllustration } from "@/components/media/lottie-illustration";
import { LordIcon } from "@/components/media/lord-icon";
import { PROGRAMS } from "@/lib/bootcamp-cms/schema";
import { initialForm } from "@/lib/bootcamp-cms/form";
import { CHANNELS, MODE_LABELS, PageEditor, ProgramEditor } from "./content-editor";
import { newId, ordered } from "./fields";

const tabs = { content: "Konten", syllabus: "Silabus", registration: "Pendaftaran" };
const formatDate = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
const dateLabel = (value) => formatDate.format(new Date(value));

function WorkspaceSkeleton() {
  const rows = useRef(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const animation = animate(rows.current.children, { opacity: [0.5, 1], duration: 750, alternate: true, loop: true, delay: (_, index) => index * 80 });
    return () => animation.pause();
  }, []);
  return <div ref={rows} className="divide-y divide-line px-5" aria-busy="true" aria-label="Memuat katalog">
    {[1, 2, 3, 4].map((row) => <div key={row} className="grid grid-cols-[2fr_1fr_1fr] gap-5 py-5"><Skeleton className="h-5 w-4/5" /><Skeleton className="h-5" /><Skeleton className="h-5" /></div>)}
  </div>;
}

function blankProgram(kind, value) {
  return {
    id: newId(), title: "", slug: "", lead: "", cover: "", coverAlt: "", visible: true, archived: false, sample: false, hours: 6,
    registration: { mode: "closed", href: "", form: initialForm([]) },
    ...(kind === "bootcamp" ? {
      track: value.tracks[0]?.key || "", start: "", weeks: 8, seats: 30, seatsLeft: 30, format: "", project: "", needs: [], plan: [], build: [], illustration: "", sksOverride: null,
    } : { topic: value.tracks[0]?.key || "", level: value.levels[0]?.key || "", perWeek: 3, lessons: [], trial: false, trialHref: "", certified: false }),
  };
}

export function BootcampWorkspace({ assets }) {
  const [snapshot, setSnapshot] = useState(null);
  const [value, setValue] = useState(null);
  const [kind, setKind] = useState("bootcamp");
  const [panel, setPanel] = useState(null);
  const [preview, setPreview] = useState("");
  const [mobile, setMobile] = useState(false);
  const [pending, setPending] = useState("load");
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [showArchive, setShowArchive] = useState(false);
  const toast = useToast();
  const matrix = useRef(null);
  const trigger = useRef(null);
  const dirty = Boolean(value && value !== snapshot.value);
  const active = panel?.id ? value?.[PROGRAMS[kind]].find((item) => item.id === panel.id) : null;

  const load = useCallback(async (signal) => {
    setPending("load");
    try {
      const response = await fetch("/api/bootcamp-cms", { cache: "no-store", signal });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Katalog gagal dimuat.");
      setSnapshot(result.data);
      setValue(result.data.value);
      setError("");
      setConflict(false);
    } catch (error) {
      if (!signal?.aborted) setError(error.message);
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
    if (!matrix.current || prefersReducedMotion()) return;
    const context = gsap.context(() => gsap.fromTo("[data-program-row]", { y: 5 }, { y: 0, duration: 0.24, stagger: 0.025, ease: "power2.out", clearProps: "transform" }), matrix);
    return () => context.revert();
  }, [kind]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const write = async (action) => {
    setPending(action);
    try {
      const response = await fetch("/api/bootcamp-cms", {
        method: { save: "PUT", publish: "POST", discard: "DELETE" }[action],
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revision: snapshot.revision, ...(action === "save" ? { value } : {}) }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        setConflict(response.status === 409);
        throw new Error(result.error || "Perubahan gagal diproses.");
      }
      setSnapshot(result.data);
      setValue(result.data.value);
      setError("");
      setConfirm("");
      toast.success({ save: "Draf disimpan", publish: "Katalog diterbitkan", discard: "Draf dibuang" }[action]);
      return result.data;
    } catch (error) {
      setError(error.message);
      setConfirm("");
      return null;
    } finally {
      setPending("");
    }
  };

  const add = (event) => {
    const item = blankProgram(kind, value);
    setValue({ ...value, [PROGRAMS[kind]]: [...value[PROGRAMS[kind]], item] });
    setShowArchive(false);
    open({ id: item.id, area: "content" }, event);
  };
  const open = (selection, event) => { trigger.current = event.currentTarget; setPanel(selection); };
  const updateActive = (item) => setValue((current) => ({ ...current, [PROGRAMS[kind]]: current[PROGRAMS[kind]].map((entry) => entry.id === item.id ? item : entry) }));
  const entries = value?.[PROGRAMS[kind]] ?? [];
  const programs = entries.filter((item) => Boolean(item.archived) === showArchive);
  const changeOrder = (index, delta) => {
    const from = entries.indexOf(programs[index]);
    const to = entries.indexOf(programs[index + delta]);
    setValue({ ...value, [PROGRAMS[kind]]: ordered(entries, from, to - from) });
  };
  const stage = dirty ? "Perubahan lokal" : snapshot?.draftAt ? `Draf · ${dateLabel(snapshot.draftAt)}` : snapshot?.publishedAt ? `Terbit · ${dateLabel(snapshot.publishedAt)}` : "Konten awal";

  return <div className="bg-cream text-navy [color-scheme:light] selection:bg-gold/35">
    <header className="border-b-4 border-gold bg-maroon px-5 py-8 text-white sm:px-9">
      <div className="mx-auto flex max-w-[84rem] flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-serif text-[clamp(2.1rem,3.7vw,3.5rem)] leading-none">Bootcamp &amp; Course</h1>
          <p className="mt-3 text-sm text-gold-soft" role="status">{pending === "load" ? "Memuat katalog…" : stage}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline-navy" size="sm"><Link href="/admin/course-registrations">Kotak masuk</Link></Button>
          <Button size="sm" variant="outline-navy" disabled={!snapshot || Boolean(pending) || conflict || (!dirty && !snapshot.draftAt)}
            onClick={async (event) => {
              trigger.current = event.currentTarget;
              const next = dirty ? await write("save") : snapshot;
              if (next) setPreview(next.revision);
            }}>Pratinjau</Button>
          <Button size="sm" variant="outline-navy" disabled={!dirty || Boolean(pending) || conflict} loading={pending === "save"} onClick={() => write("save")}>Simpan draf</Button>
          <Button size="sm" variant="navy" className="bg-gold text-navy hover:bg-gold-soft hover:text-navy" disabled={!snapshot?.draftAt || dirty || Boolean(pending) || conflict}
            onClick={(event) => { trigger.current = event.currentTarget; setConfirm("publish"); }}>Terbitkan</Button>
        </div>
      </div>
    </header>
    <div className="mx-auto max-w-[84rem] space-y-6 px-4 py-7 sm:px-8">
      {error && <Banner variant={conflict ? "warning" : "danger"} title={conflict ? "Draf lain sudah tersimpan" : undefined}
        action={(conflict || !snapshot) && <Button size="sm" variant="outline-navy" onClick={() => {
          if (dirty) setConfirm("reload"); else load();
        }}>Muat ulang</Button>}>{error}</Banner>}
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex flex-wrap items-center gap-2">
          {Object.entries(MODE_LABELS).map(([key, label]) => <Button key={key} size="sm" variant={kind === key ? "navy" : "outline-navy"} aria-pressed={kind === key}
            onClick={() => { setKind(key); setShowArchive(false); }}>{label}</Button>)}
          <Button size="sm" variant={showArchive ? "navy" : "ghost"} aria-pressed={showArchive} disabled={!value} onClick={() => setShowArchive(!showArchive)}>Arsip</Button>
          <Button size="sm" variant="maroon" disabled={!value || Boolean(pending)} onClick={add}>Tambah {MODE_LABELS[kind]}</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {snapshot?.draftAt && <Button size="sm" variant="ghost" disabled={Boolean(pending) || conflict} onClick={(event) => { trigger.current = event.currentTarget; setConfirm("discard"); }}>Buang draf</Button>}
          <SpotlightCard as="button" type="button" disabled={!value} onClick={(event) => open({ area: "page" }, event)}
            className="inline-flex min-h-8 items-center gap-2 rounded-md border border-maroon/25 bg-white px-3 text-xs font-semibold text-maroon before:pointer-events-none before:absolute before:left-[var(--mx,0px)] before:top-[var(--my,0px)] before:-z-10 before:size-12 before:-translate-1/2 before:rounded-full before:bg-gold/30 before:opacity-0 before:blur-lg before:transition-opacity hover:before:opacity-100 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-maroon motion-reduce:before:transition-none">
            Pengaturan halaman <LordIcon name="arrow-right" size={15} trigger="hover" colors="primary:#6e1423,secondary:#c9a227" />
          </SpotlightCard>
        </div>
      </div>
      <section ref={matrix} className="overflow-hidden rounded-lg border border-line bg-white" aria-labelledby="program-table-heading">
        <h2 id="program-table-heading" className="sr-only">{showArchive ? "Program diarsipkan" : `Katalog ${MODE_LABELS[kind]}`}</h2>
        {!value ? pending ? <WorkspaceSkeleton /> : null : programs.length ? <div className="sm:overflow-x-auto">
          <table className="block w-full text-left sm:table">
            <thead className="hidden border-b border-line bg-cream/60 text-xs font-semibold text-navy sm:table-header-group">
              <tr><th scope="col" className="px-5 py-3">Program</th><th scope="col" className="px-3 py-3">Silabus</th><th scope="col" className="px-3 py-3">Pendaftaran</th><th scope="col" className="px-3 py-3">Urutan</th></tr>
            </thead>
            <tbody className="block divide-y divide-line sm:table-row-group">
              {programs.map((item, index) => <tr data-program-row key={item.id} className="grid grid-cols-2 gap-x-2 gap-y-2 p-4 transition-colors hover:bg-cream/50 sm:table-row sm:p-0">
                <th scope="row" className="col-span-2 min-w-0 text-sm font-medium sm:w-[44%] sm:px-5 sm:py-4">
                  <button type="button" className="block break-words rounded text-left font-serif text-lg leading-snug text-navy hover:text-maroon focus-visible:outline-2 focus-visible:outline-maroon"
                    onClick={(event) => open({ id: item.id, area: "content" }, event)}>{item.title || "Program baru"}</button>
                  <p className="mt-1 text-xs text-navy/75">{item.archived ? "Diarsipkan" : item.visible ? "Tampil di katalog" : "Disembunyikan"}{item.sample && " · Contoh"}</p>
                </th>
                <td className="sm:px-3 sm:py-4">
                  <Button variant="outline-navy" size="sm" onClick={(event) => open({ id: item.id, area: "syllabus" }, event)}
                    aria-label={`Silabus ${item.title}`}>{kind === "bootcamp" ? `${item.plan.length} minggu` : `${item.lessons.length} pelajaran`}</Button>
                </td>
                <td className="sm:px-3 sm:py-4">
                  <Button variant={item.registration.mode === "closed" ? "outline-navy" : "navy"} size="sm" onClick={(event) => open({ id: item.id, area: "registration" }, event)}
                    aria-label={`Pendaftaran ${item.title}`}>{CHANNELS[item.registration.mode]}</Button>
                </td>
                <td className="col-span-2 sm:px-3 sm:py-4">
                  {showArchive ? <Button variant="ghost" size="sm" onClick={() => setValue({ ...value, [PROGRAMS[kind]]: entries.map((entry) => entry.id === item.id ? { ...entry, archived: false } : entry) })}>Pulihkan</Button>
                    : <div className="flex flex-wrap gap-1">{[-1, 1].map((delta) => <Button key={delta} variant="ghost" size="sm" disabled={index + delta < 0 || index + delta >= programs.length}
                      onClick={() => changeOrder(index, delta)} aria-label={`${delta < 0 ? "Naikkan" : "Turunkan"} ${item.title}`}>{delta < 0 ? "Naik" : "Turun"}</Button>)}</div>}
                </td>
              </tr>)}
            </tbody>
          </table>
        </div> : <div className="grid min-h-64 place-content-center justify-items-center gap-2 px-5 text-center">
          <LottieIllustration src="/lottie/empty-news.json" className="size-24" loop={false} />
          <p className="font-serif text-xl">{showArchive ? "Arsip program kosong" : "Katalog masih kosong"}</p>
        </div>}
      </section>
    </div>
    <Sheet open={Boolean(panel)} onOpenChange={(open) => !open && setPanel(null)}>
      <SheetContent className="w-full max-w-none overflow-y-auto bg-cream px-5 pb-10 pt-6 sm:w-[min(100%,48rem)] sm:max-w-none sm:px-8"
        onCloseAutoFocus={(event) => { event.preventDefault(); trigger.current?.focus(); }}>
        {panel && value && <div className="space-y-6">
          <div className="border-b border-gold pb-5 pr-8">
            <SheetTitle className="break-words font-serif text-2xl text-navy">{active?.title || (panel.area === "page" ? "Pengaturan halaman" : "Program baru")}</SheetTitle>
            <SheetDescription className="mt-2 text-sm text-navy/80">{active ? MODE_LABELS[kind] : "Konten yang dipakai oleh kedua tampilan katalog."}</SheetDescription>
          </div>
          {active ? <>
            <div className="flex flex-wrap items-center gap-2">
              {Object.entries(tabs).map(([area, label]) => <Button key={area} size="sm" variant={panel.area === area ? "navy" : "outline-navy"} aria-pressed={panel.area === area}
                onClick={() => setPanel({ ...panel, area })}>{label}</Button>)}
            </div>
            <ProgramEditor key={`${active.id}:${panel.area}`} kind={kind} program={active} area={panel.area} value={value}
              onChange={updateActive} assets={assets} published={snapshot.publishedIds.includes(active.id)} />
            {!active.archived && <div className="border-t border-line pt-5"><Button size="sm" variant="outline-navy" onClick={() => { updateActive({ ...active, visible: false, archived: true }); setPanel(null); }}>Arsipkan program</Button></div>}
          </> : <PageEditor value={value} onChange={setValue} assets={assets} />}
        </div>}
      </SheetContent>
    </Sheet>
    <Modal open={Boolean(preview)} onOpenChange={(open) => !open && setPreview("")}>
      <ModalContent className="flex h-[calc(100dvh-2rem)] max-w-[86rem] flex-col gap-3 bg-cream p-4" onCloseAutoFocus={(event) => { event.preventDefault(); trigger.current?.focus(); }}>
        <div className="flex flex-wrap items-center justify-between gap-3 pr-12">
          <ModalTitle>Pratinjau katalog</ModalTitle>
          <div className="flex gap-2">
            <Button size="sm" variant={!mobile ? "navy" : "outline-navy"} aria-pressed={!mobile} onClick={() => setMobile(false)}>Desktop</Button>
            <Button size="sm" variant={mobile ? "navy" : "outline-navy"} aria-pressed={mobile} onClick={() => setMobile(true)}>Ponsel</Button>
          </div>
        </div>
        <ModalDescription className="sr-only">Lihat draf sebagai pengunjung.</ModalDescription>
        {preview && <iframe title="Draf Bootcamp dan Course" sandbox="allow-same-origin allow-scripts allow-popups"
          src={`/admin/bootcamp/pratinjau?revisi=${encodeURIComponent(preview)}`} className={`mx-auto min-h-0 max-w-full flex-1 border border-line bg-white ${mobile ? "w-[390px]" : "w-full"}`} />}
      </ModalContent>
    </Modal>
    <ConfirmModal open={Boolean(confirm)} onOpenChange={(open) => !open && setConfirm("")} destructive={confirm !== "publish"} loading={Boolean(pending)}
      onCloseAutoFocus={(event) => { event.preventDefault(); trigger.current?.focus(); }}
      title={{ publish: "Terbitkan draf?", discard: "Buang draf?", reload: "Muat versi server?" }[confirm]}
      description={{ publish: "Konten dan konfigurasi pendaftaran akan tampil di katalog publik.", discard: "Perubahan draf dan isian lokal akan dihapus.", reload: "Perubahan lokal akan diganti dengan versi server." }[confirm]}
      confirmLabel={{ publish: "Terbitkan", discard: "Buang draf", reload: "Muat ulang" }[confirm]} onConfirm={() => {
        if (confirm === "reload") { setConfirm(""); load(); } else write(confirm);
      }} />
  </div>;
}
