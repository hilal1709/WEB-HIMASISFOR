"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, stagger } from "animejs";
import { prefersReducedMotion } from "@/lib/motion";
import { Flip } from "@/lib/scroll";
import { Spotlight } from "@/components/aceternity/spotlight";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Modal, ModalContent, ModalDescription, ModalFooter, ModalTitle } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { Field, fieldId, moveItem, newKey } from "./fields";
import { FaqAudiencesPanel, FaqCopyPanel } from "./copy-panel";
import { FaqQuestionIndex } from "./question-index";
import styles from "./workspace.module.css";

const endpoint = "/api/faq-cms";
const notice = { appearance: "faq" };
const savedText = { save: "Draf tersimpan", publish: "FAQ diterbitkan", discard: "Draf dibuang" };
const stamp = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
const editLabels = { cards: "pertanyaan", drawers: "topik", personas: "kelompok pembaca" };

function editAt(value, [key, ...rest], entry) {
  const next = Array.isArray(value) ? [...value] : { ...value };
  next[key] = rest.length ? editAt(value[key], rest, entry) : entry;
  return next;
}

function focusField(path) {
  requestAnimationFrame(() => {
    const field = document.getElementById(fieldId(path));
    field?.scrollIntoView({ block: "nearest" });
    field?.focus({ preventScroll: true });
  });
}

function restoreFocus(event, ...targets) {
  const target = targets.find((element) => element?.isConnected && element !== document.body && !element.matches(":disabled"));
  if (!target) return;
  event.preventDefault();
  target.focus({ preventScroll: true });
}

function LoadingLines({ label }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const paint = animate(ref.current.querySelectorAll("span"), {
      opacity: [0.32, 0.8], duration: 620, delay: stagger(90), alternate: true, loop: true, ease: "inOutSine",
    });
    return () => paint.revert();
  }, []);
  return <div ref={ref} className={styles.loading} role="status">
    <p>{label}</p>
    <div aria-hidden><span /><span /><span /></div>
  </div>;
}

function Preview({ revision, onClose, restore }) {
  const [frameReady, setFrameReady] = useState(false);
  const [mobile, setMobile] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  return <Modal open onOpenChange={(next) => !next && onClose()}>
    <ModalContent className={styles.preview} closeLabel="Tutup pratinjau" onCloseAutoFocus={restore}>
      <div className={styles.previewHeader}>
        <div><ModalTitle>Pratinjau FAQ</ModalTitle><ModalDescription>Draf tersimpan</ModalDescription></div>
        <div className={styles.rowActions} role="group" aria-label="Ukuran pratinjau">
          <Button type="button" size="sm" variant={mobile ? "outline-navy" : "maroon"} aria-pressed={!mobile} onClick={() => setMobile(false)}>Desktop</Button>
          <Button type="button" size="sm" variant={mobile ? "maroon" : "outline-navy"} aria-pressed={mobile} onClick={() => setMobile(true)}>Ponsel</Button>
        </div>
      </div>
      <div className={styles.previewStage}>
        {!frameReady && <div className={styles.previewLoading}><LoadingLines label="Memuat pratinjau…" /></div>}
        <iframe title="Draf halaman FAQ" className={mobile ? styles.frameMobile : styles.frameDesktop}
          src={`/admin/faq/pratinjau?revisi=${encodeURIComponent(revision)}`} onLoad={() => setFrameReady(true)}
          sandbox="allow-scripts allow-same-origin allow-popups" allow="clipboard-write" />
      </div>
    </ModalContent>
  </Modal>;
}

export function FaqWorkspace() {
  const toast = useToast();
  const [snapshot, setSnapshot] = useState(null);
  const [value, setValue] = useState(null);
  const [desks, setDesks] = useState([]);
  const [pending, setPending] = useState("load");
  const [issue, setIssue] = useState(null);
  const [query, setQuery] = useState("");
  const [topicFilter, setTopicFilter] = useState("");
  const [panel, setPanel] = useState(null);
  const [copyGroup, setCopyGroup] = useState("hero");
  const [topic, setTopic] = useState(null);
  const [card, setCard] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [preview, setPreview] = useState(null);
  const workspace = useRef(null);
  const flip = useRef(null);
  const requestBusy = useRef(false);
  const previewButton = useRef(null);
  const panelOpener = useRef(null);
  const confirmOpener = useRef(null);

  const dirty = Boolean(snapshot) && value !== snapshot.value;
  const hasContent = value !== null;
  const busy = pending !== null;
  const filteredTopic = value?.drawers.some(({ key }) => key === topicFilter) ? topicFilter : "";

  const load = useCallback(async () => {
    if (requestBusy.current) return;
    requestBusy.current = true;
    setPending("load");
    setIssue(null);
    try {
      const response = await fetch(endpoint, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Konten FAQ gagal dimuat.");
      setSnapshot(result.data);
      setValue(result.data.value);
      setDesks(result.desks);
    } catch (error) {
      setIssue({ message: error instanceof SyntaxError ? "Konten FAQ gagal dimuat." : error.message, reload: true });
    } finally {
      requestBusy.current = false;
      setPending(null);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!hasContent || (!dirty && !requestBusy.current)) return;
    const warn = (event) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, hasContent, busy]);

  useLayoutEffect(() => {
    if (!flip.current || !workspace.current) return;
    Flip.from(flip.current, { targets: workspace.current.querySelectorAll("[data-flip-id]"), duration: 0.38, ease: "power3.out", nested: true });
    flip.current = null;
  }, [value]);

  function change(path, entry) {
    setValue((current) => editAt(current, path.split("."), entry));
    if (issue?.path === path) setIssue(null);
    if (/^cards\.\d+\.drawer$/.test(path) && filteredTopic) setTopicFilter(entry);
  }

  function resetFilters() {
    setQuery("");
    setTopicFilter("");
  }

  function openPanel(next) {
    panelOpener.current = document.activeElement;
    setPanel(next);
  }

  function openConfirm(next) {
    confirmOpener.current = document.activeElement;
    setConfirm(next);
  }

  function addTopic() {
    const key = newKey("topik");
    change("drawers", [...value.drawers, { key, label: "", code: "", desk: "", hidden: false, contactHref: "", contactName: "", contactDescription: "" }]);
    resetFilters();
    setTopic(key);
    focusField(`drawers.${value.drawers.length}.label`);
  }

  function addCard(drawer) {
    const slug = newKey("pertanyaan");
    change("cards", [...value.cards, { slug, drawer, q: "", a: "", hidden: false, sample: false, personas: [], source: { label: "", href: "" } }]);
    setQuery("");
    setCard(slug);
    focusField(`cards.${value.cards.length}.q`);
  }

  function recordOrder() {
    if (!prefersReducedMotion() && workspace.current) flip.current = Flip.getState(workspace.current.querySelectorAll("[data-flip-id]"));
  }

  function moveCard(from, to) {
    recordOrder();
    const next = [...value.cards];
    [next[from], next[to]] = [next[to], next[from]];
    change("cards", next);
  }

  function remove(list, id, label) {
    openConfirm({ kind: "remove", list, id, label });
  }

  function applyRemoval({ list, id }) {
    setValue((current) => {
      const next = { ...current, [list]: current[list].filter((item) => (list === "cards" ? item.slug : item.key) !== id) };
      if (list === "personas") next.cards = current.cards.map((item) => ({ ...item, personas: item.personas.filter((key) => key !== id) }));
      return next;
    });
  }

  function showField(path) {
    const [root, index] = path.split(".");
    if (root === "cards" || root === "drawers") {
      resetFilters();
      if (root === "cards") setCard(value.cards[index]?.slug);
      else setTopic(value.drawers[index]?.key);
    } else if (root === "personas") {
      openPanel("audiences");
    } else {
      const groupFor = {
        banner: "banner", breadcrumbs: "hero", hints: "hero", references: "closing",
        contactHref: "ask", defaultDesk: "ask", contactName: "ask", contactDescription: "ask",
        heroPose: "hero", closingPose: "closing", emptyIllustration: "catalog",
      };
      setCopyGroup(root === "copy" ? index : groupFor[index] ?? groupFor[root] ?? "hero");
      openPanel("copy");
    }
    focusField(path);
  }

  async function perform(action) {
    if (!snapshot || requestBusy.current) return;
    if (action === "preview" && !dirty && snapshot.draftAt) {
      setPreview(snapshot.revision);
      return;
    }
    requestBusy.current = true;
    setIssue(null);
    setPending(action);
    const method = action === "publish" ? "POST" : action === "discard" ? "DELETE" : "PUT";
    try {
      const response = await fetch(endpoint, {
        method, cache: "no-store", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revision: snapshot.revision, ...(method === "PUT" ? { value } : {}) }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        setIssue({ message: result.error || "Perubahan FAQ gagal diproses.", path: result.path, reload: response.status === 409 });
        return;
      }
      setSnapshot(result.data);
      setValue(result.data.value);
      if (action === "preview") setPreview(result.data.revision);
      else toast.success(savedText[action], notice);
    } catch {
      setIssue({ message: "Koneksi terputus. Coba lagi saat koneksi tersedia." });
    } finally {
      requestBusy.current = false;
      setPending(null);
    }
  }

  function finishConfirm() {
    const action = confirm;
    setConfirm(null);
    if (action.kind === "remove") applyRemoval(action);
    else if (action.kind === "reload") load();
    else perform(action.kind);
  }

  const confirmCopy = confirm && {
    publish: ["Terbitkan FAQ?", "Draf ini akan langsung tampil di situs publik.", "Terbitkan"],
    discard: ["Buang draf FAQ?", "Editor akan memuat versi terbit atau konten awal.", "Buang draf"],
    reload: ["Muat versi terbaru?", "Perubahan di editor yang belum disimpan akan hilang.", "Muat ulang"],
    remove: [`Hapus ${editLabels[confirm.list]}?`, confirm.label, "Hapus dari draf"],
  }[confirm.kind];

  return <div ref={workspace} className={styles.workspace} aria-busy={busy}>
    <header className={styles.header}>
      <div>
        <h1 tabIndex={-1}>CMS FAQ</h1>
        {value && <p>{value.cards.length} pertanyaan <span aria-hidden>·</span> {value.drawers.length} topik</p>}
      </div>
      <div className={styles.headerActions}>
        <Button variant="outline-navy" asChild><a href="/faq" target="_blank" rel="noopener">Lihat FAQ publik</a></Button>
        <Button id="faq-open-copy" type="button" variant="maroon" disabled={!value || busy} onClick={() => openPanel("copy")}>Teks halaman</Button>
      </div>
    </header>

    {pending === "load" && !value && <LoadingLines label="Memuat konten FAQ…" />}
    {!value && issue && <Banner variant="danger" className={styles.banner} title={issue.message}>
      <Button type="button" size="sm" variant="outline-navy" onClick={load} disabled={busy}>Coba lagi</Button>
    </Banner>}
    {value && <>
      <fieldset className={styles.editor} disabled={busy}>
        <div className={styles.toolbar}>
          <Field path="search" label="Cari pertanyaan atau jawaban" type="search" value={query} onChange={setQuery} />
          <Field path="filter" label="Topik di editor" value={filteredTopic} onChange={setTopicFilter}
            options={[["", "Semua topik"], ...value.drawers.map(({ key, label }) => [key, label || "Topik baru"])]} />
          <div className={styles.toolbarActions}>
            <Button id="faq-open-audiences" type="button" variant="outline-navy" onClick={() => openPanel("audiences")}>Kelompok pembaca</Button>
            <Button type="button" variant="maroon" onClick={addTopic}>Tambah topik</Button>
          </div>
        </div>
        <FaqQuestionIndex value={value} query={query} topicFilter={filteredTopic} desks={desks} errorPath={issue?.path}
          view={{ topic, card }} actions={{
            reset: resetFilters, onField: change, addCard, remove, moveCard,
            toggleTopic: (key) => setTopic((current) => current === key ? null : key),
            toggleCard: (slug) => setCard((current) => current === slug ? null : slug),
            moveTopic: (i, direction) => {
              recordOrder();
              change("drawers", moveItem(value.drawers, i, direction));
            },
          }} />
      </fieldset>

      <div className={styles.dockWrap}>
        {issue && <Banner variant="danger" className={styles.banner} title={issue.message}>
          {issue.reload && <Button type="button" size="sm" variant="outline-navy" onClick={() => dirty ? openConfirm({ kind: "reload" }) : load()}>Muat versi terbaru</Button>}
          {issue.path && <Button type="button" size="sm" variant="outline-navy" onClick={() => showField(issue.path)}>Lihat isian</Button>}
        </Banner>}
        <div className={styles.dock}>
          <div className={styles.dockStatus}>
            <strong>{dirty ? "Belum disimpan" : snapshot?.draftAt ? "Draf" : snapshot?.publishedAt ? "Terbit" : "Konten awal"}</strong>
            {(snapshot?.draftAt || snapshot?.publishedAt) && <time dateTime={snapshot.draftAt ?? snapshot.publishedAt}>{stamp.format(new Date(snapshot.draftAt ?? snapshot.publishedAt))} WIB</time>}
          </div>
          <div className={styles.dockActions}>
            {snapshot?.draftAt && <Button type="button" variant="ghost" className={styles.dockQuiet} disabled={busy} onClick={() => openConfirm({ kind: "discard" })}>Buang draf</Button>}
            <Button type="button" variant="outline-navy" disabled={busy || (!dirty && Boolean(snapshot?.draftAt))} loading={pending === "save"} onClick={() => perform("save")}>Simpan draf</Button>
            <span ref={previewButton} className={styles.previewButton}>
              <Button type="button" variant="outline-navy" disabled={busy} loading={pending === "preview"} onClick={() => perform("preview")}>Pratinjau</Button>
            </span>
            <Button type="button" variant="maroon" className={styles.publish} disabled={busy || dirty || !snapshot?.draftAt} loading={pending === "publish"}
              onClick={() => openConfirm({ kind: "publish" })}>Terbitkan</Button>
          </div>
        </div>
      </div>

      <FaqCopyPanel open={panel === "copy"} onClose={() => setPanel(null)}
        onRestoreFocus={(event) => restoreFocus(event, panelOpener.current, document.getElementById("faq-open-copy"))} value={value} change={change} active={copyGroup}
        onGroup={setCopyGroup} desks={desks} errorPath={issue?.path} busy={busy} />
      <FaqAudiencesPanel open={panel === "audiences"} onClose={() => setPanel(null)}
        onRestoreFocus={(event) => restoreFocus(event, panelOpener.current, document.getElementById("faq-open-audiences"))} items={value.personas} replace={(items) => change("personas", items)}
        onRemove={({ key, label }) => remove("personas", key, label)} errorPath={issue?.path} busy={busy} />
    </>}
    {preview && <Preview revision={preview} onClose={() => setPreview(null)}
      restore={(event) => restoreFocus(event, previewButton.current?.querySelector("button"))} />}
    <Modal open={Boolean(confirm)} onOpenChange={(next) => !next && setConfirm(null)}>
      <ModalContent className={styles.confirm} {...(!confirmCopy?.[1] && { "aria-describedby": undefined })}
        onCloseAutoFocus={(event) => restoreFocus(event, confirmOpener.current, document.getElementById("faq-add-audience"), workspace.current?.querySelector("h1"))}>
        {confirm?.kind === "publish" && <Spotlight fill="var(--gold-soft)" className={styles.spotlight} />}
        <div className="relative z-10">
          {confirmCopy && <>
            <ModalTitle>{confirmCopy[0]}</ModalTitle>
            {confirmCopy[1] && <ModalDescription className="mt-2 break-words">{confirmCopy[1]}</ModalDescription>}
            <ModalFooter>
              <Button type="button" variant="outline-navy" onClick={() => setConfirm(null)}>Batal</Button>
              <Button type="button" variant="maroon" onClick={finishConfirm}>{confirmCopy[2]}</Button>
            </ModalFooter>
          </>}
        </div>
      </ModalContent>
    </Modal>
  </div>;
}
