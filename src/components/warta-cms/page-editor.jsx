"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Flip } from "@/lib/scroll";
import { prefersReducedMotion } from "@/lib/motion";
import { findRedundancy } from "@/lib/cms/redundancy";
import { BLOCK_NAMES, RUBRIC_KEYS, WARTA_GROUPS, WARTA_ILLUSTRATIONS, WARTA_MASCOTS } from "@/lib/warta-config";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";
import { MediaField, SelectField, TextField, Toggle } from "./fields";

const names = {
  title: "Judul", accent: "Bagian judul miring", intro: "Pengantar", breadcrumb: "Label jejak halaman", home: "Label beranda",
  breadcrumbLabel: "Nama navigasi jejak halaman", edition: "Baris edisi", date: "Baris tempat dan tanggal",
  count: "Jumlah tulisan", issue: "Judul ringkasan edisi", categories: "Jumlah kategori", showEdition: "Tampilkan baris edisi",
  showIssue: "Tampilkan ringkasan edisi", mascot: "Pose Elvo", mascotText: "Pesan Elvo", showCover: "Tampilkan sorotan utama",
  coverMode: "Sumber sorotan", label: "Label", description: "Deskripsi", empty: "Judul saat kosong", filtered: "Judul saat pencarian kosong",
  tabs: "Nama navigasi rubrik", placeholder: "Placeholder pencarian", clear: "Tombol hapus kata kunci",
  results: "Ringkasan hasil", reset: "Tombol lepas filter", emptyText: "Pesan saat kosong", filteredText: "Petunjuk pencarian kosong",
  illustration: "Ilustrasi saat kosong", loadMore: "Tombol muat berita lain", moreTitle: "Judul notifikasi edisi paling awal",
  moreBody: "Isi notifikasi edisi paling awal", pageSize: "Berita yang ditampilkan di awal",
  body: "Isi", href: "Tautan", dismissible: "Bisa ditutup", close: "Tombol tutup", number: "Label nomor halaman",
  show: "Tampilkan pilihan redaksi", mode: "Mode", previous: "Sebelumnya", next: "Berikutnya", related: "Judul bacaan berikutnya",
  relatedAccent: "Bagian judul bacaan miring", showRelated: "Tampilkan bacaan terkait", toc: "Nama navigasi daftar isi",
  tocTitle: "Judul daftar isi", share: "Tombol bagikan", copied: "Tombol sesudah disalin",
  copiedTitle: "Judul notifikasi tautan disalin", copiedBody: "Isi notifikasi tautan disalin", shareError: "Judul gagal menyalin",
  shareErrorBody: "Isi gagal menyalin", byline: "Nama penulis bawaan", minutes: "Durasi baca", shortMinutes: "Durasi baca singkat",
  footer: "Catatan akhir tulisan", enlarge: "Label pembesar foto", photo: "Nama foto bawaan", previousPhoto: "Foto sebelumnya",
  nextPhoto: "Foto berikutnya", keyboard: "Petunjuk keyboard kalender", previousMonth: "Bulan sebelumnya", nextMonth: "Bulan berikutnya",
  detail: "Tombol lihat brosur", previousSheet: "Tombol lembar sebelumnya", nextSheet: "Tombol lembar berikutnya",
  time: "Label waktu", place: "Label tempat", modes: "Opsi mode", luring: "Luring", daring: "Daring", hibrid: "Hibrid",
  eventLink: "Label tautan acara", openLink: "Tombol buka ruang daring", summary: "Keterangan agenda bawaan",
  calendar: "Tombol tambah ke kalender", register: "Tombol daftar", registerInfo: "Tombol info pendaftaran",
  registerOpened: "Notifikasi tautan pendaftaran dibuka", registerPending: "Judul notifikasi pendaftaran menyusul",
  registerPendingBody: "Isi notifikasi pendaftaran menyusul", downloaded: "Judul notifikasi kalender diunduh",
  downloadedBody: "Isi notifikasi kalender diunduh", downloadError: "Notifikasi gagal mengunduh kalender",
  live: "Agenda berlangsung", past: "Agenda lewat", today: "Agenda hari ini", tomorrow: "Agenda besok",
  days: "Hitung mundur agenda", hint: "Petunjuk kendali kalender", emptyBody: "Pesan agenda kosong",
  emptyIllustration: "Ilustrasi agenda kosong", archive: "Judul arsip", archiveCount: "Jumlah arsip", archiveClose: "Tutup arsip",
  archiveOpen: "Buka arsip", zone: "Label zona waktu", kicker: "Label pembuka", curtain: "Status pembuka",
  index: "Status pemuatan Warta", reader: "Status pemuatan halaman baca", image: "Alamat gambar berbagi",
  publisher: "Penerbit", rssTitle: "Judul RSS", rssDescription: "Deskripsi RSS", missing: "Judul saat tulisan tidak ditemukan",
};

const fieldsWithTemplates = {
  edition: "{tahun}, {edisi}", date: "{tanggal}", count: "{jumlah}", categories: "{jumlah}",
  empty: "{rubrik}", filtered: "{rubrik}", results: "{jumlah}, {kata}", number: "{nomor}",
  minutes: "{jumlah}", shortMinutes: "{jumlah}", footer: "{tanggal}, {rubrik}", enlarge: "{gambar}",
  today: "{jumlah}", days: "{jumlah}", archiveCount: "{jumlah}",
};
const paragraphFields = /^(intro|description|body|summary|hint|emptyText|filteredText|moreBody|.*Body)$/;

function CollectionEditor({ type, rows, onChange }) {
  const [listIds, setListIds] = useState(() => rows.map((_, index) => index));
  const nextId = useRef(rows.length);
  const links = type === "links";
  const remove = (index) => {
    setListIds((existing) => existing.filter((_, i) => i !== index));
    onChange(rows.filter((_, i) => i !== index));
  };
  const add = () => {
    setListIds((existing) => [...existing, nextId.current++]);
    onChange([...rows, links ? { label: "", body: "", href: "" } : { label: "", key: crypto.randomUUID() }]);
  };
  return <div className="space-y-4">
    <h3 className="border-b border-line pb-2 text-sm font-semibold text-navy">{links ? "Daftar tautan" : "Daftar kategori"}</h3>
    {rows.map((row, index) => <div key={listIds[index] ?? index} className={`grid items-end gap-3 ${links ? "md:grid-cols-[1fr_1fr_1.2fr_auto]" : "grid-cols-[1fr_auto]"}`}>
      {(links ? ["label", "href", "body"] : ["label"]).map((key) => (
        <TextField key={key} label={key === "label" ? (links ? "Nama tautan" : "Nama kategori") : names[key]} value={row[key]}
          onChange={(next) => onChange(rows.map((item, i) => i === index ? { ...item, [key]: next } : item))} />
      ))}
      <Button variant="ghost" type="button" size="sm" className="text-maroon" onClick={() => remove(index)} aria-label={`Hapus ${row.label || (links ? "tautan" : "kategori")}`}>Hapus</Button>
    </div>)}
    <Button variant="outline-navy" type="button" size="sm" onClick={add} disabled={rows.length >= (links ? 12 : 40)}>
      {links ? "Tambah tautan" : "Tambah kategori"}
    </Button>
  </div>;
}

function CuratedFields({ group, value, update, rows }) {
  const selected = (value.sideIds || value.ids || "").split(",").filter(Boolean);
  const available = rows.filter((item) => item.kind === (group === "masthead" ? "berita" : "artikel") && item.status === "terbit");
  const options = [["", "Pilih tulisan"], ...available.map((item) => [item.key, item.publishedTitle || item.title])];
  const rejoin = (ids) => ids.filter(Boolean).join(",");
  if (group === "masthead") return <>
    <SelectField label="Berita utama" value={value.leadId} onChange={(id) => update("leadId", id)} options={options.filter(([id]) => !selected.includes(id))} />
    <SelectField label="Sorotan pendamping pertama" value={selected[0] ?? ""} onChange={(id) => update("sideIds", rejoin([id, selected[1]]))}
      options={options.filter(([id]) => !id || (id !== value.leadId && id !== selected[1]))} />
    <SelectField label="Sorotan pendamping kedua" value={selected[1] ?? ""} onChange={(id) => update("sideIds", rejoin([selected[0], id]))}
      options={options.filter(([id]) => !id || (id !== value.leadId && id !== selected[0]))} />
  </>;
  return <fieldset className="space-y-3">
    <legend className="mb-2 text-sm font-semibold text-navy">Artikel pilihan</legend>
    {available.length === 0 && <p className="text-sm text-navy/70">Terbitkan artikel untuk menambah pilihan.</p>}
    {available.map((item) => <Toggle key={item.key} label={item.publishedTitle || item.title} checked={selected.includes(item.key)}
      onChange={(checked) => update("ids", rejoin(checked ? [...selected, item.key] : selected.filter((id) => id !== item.key)))} />)}
  </fieldset>;
}

function GroupFields({ group, value, update, rows, onUploading }) {
  return <div className="grid gap-5 md:grid-cols-2">
    {Object.entries(value).map(([key, field]) => {
      if (["leadId", "sideIds", "ids"].includes(key)) return null;
      if (Array.isArray(field)) return <div key={key} className="md:col-span-2"><CollectionEditor type={key} rows={field} onChange={(next) => update(key, next)} /></div>;
      if (typeof field === "object") return <fieldset key={key} className="space-y-4 border-t border-line pt-3 md:col-span-2">
        <legend className="text-sm font-semibold text-navy">{names[key]}</legend>
        <GroupFields group={group} value={field} update={(child, next) => update(key, { ...field, [child]: next })} rows={rows} onUploading={onUploading} />
      </fieldset>;
      const label = names[key] ?? key;
      if (typeof field === "boolean") return <div key={key} className="flex items-center"><Toggle label={label} checked={field} onChange={(next) => update(key, next)} /></div>;
      if (group === "seo" && key === "image") return <div key={key} className="md:col-span-2">
        <MediaField label={label} value={field} onChange={(next) => update(key, next)} onUploading={onUploading} />
      </div>;
      const options = key === "mascot" ? WARTA_MASCOTS.map((pose) => [pose, pose || "Sembunyikan Elvo"])
        : ["illustration", "emptyIllustration"].includes(key) ? [["", "Sembunyikan ilustrasi"], ...WARTA_ILLUSTRATIONS.map((path, index) => [path, index ? "Kalender" : "Lembar koran"])]
          : key === "coverMode" || (group === "picks" && key === "mode") ? [["otomatis", "Otomatis"], ["manual", "Pilih sendiri"]] : null;
      if (options) return <SelectField key={key} label={key === "mode" ? "Sumber pilihan" : label} value={field} onChange={(next) => update(key, next)} options={options} />;
      return <TextField key={key} label={label} value={field} onChange={(next) => update(key, typeof field === "number" ? Number(next) : next)}
        type={typeof field === "number" ? "number" : "text"} multiline={paragraphFields.test(key)}
        hint={fieldsWithTemplates[key] ? `Variabel ${fieldsWithTemplates[key]}` : undefined} maxLength={600} />;
    })}
    {((group === "masthead" && value.coverMode === "manual") || (group === "picks" && value.mode === "manual")) &&
      <CuratedFields group={group} value={value} update={update} rows={rows} />}
  </div>;
}

function BlockOrder({ value, onChange }) {
  const container = useRef(null);
  const animated = useRef(null);
  const drag = useRef("");
  const [announcement, setAnnouncement] = useState("");
  useLayoutEffect(() => {
    if (animated.current) {
      const motion = Flip.from(animated.current, { duration: 0.28, ease: "power2.out" });
      animated.current = null;
      return () => motion.kill();
    }
  }, [value]);

  function move(from, to) {
    if (from === to || from < 0 || to < 0 || to >= value.length) return;
    if (!prefersReducedMotion()) animated.current = Flip.getState(container.current.querySelectorAll("[data-block]"));
    const next = [...value];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
    setAnnouncement(`${BLOCK_NAMES[item.id]} di posisi ${to + 1}.`);
  }

  return <ol ref={container} className="divide-y divide-line border-y border-line">
    {value.map(({ id, visible }, index) => (
      <li key={id} data-block data-flip-id={id} onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
        event.preventDefault();
        move(value.findIndex((block) => block.id === drag.current), index);
        drag.current = "";
      }} className="grid items-center gap-x-3 gap-y-2 py-3.5 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto] sm:py-3">
        <span draggable onDragStart={(event) => {
          event.dataTransfer.setData("text/plain", id);
          event.dataTransfer.effectAllowed = "move";
          drag.current = id;
        }} onDragEnd={() => { drag.current = ""; }} aria-hidden="true" className="hidden cursor-grab p-2 text-navy/60 sm:block">
          <svg width="14" height="18" viewBox="0 0 14 18" fill="currentColor" aria-hidden>{[3, 9, 15].map((y) => <g key={y}><circle cx="4" cy={y} r="1.4" /><circle cx="10" cy={y} r="1.4" /></g>)}</svg>
        </span>
        <p className="font-medium text-navy">{BLOCK_NAMES[id]}</p>
        <Toggle label={`Tampilkan ${BLOCK_NAMES[id].toLocaleLowerCase("id")}`} checked={visible} onChange={(next) => onChange(value.map((entry) => entry.id === id ? { ...entry, visible: next } : entry))} />
        <div className="flex gap-1">
          <Button type="button" variant="ghost" size="sm" disabled={index === 0} onClick={() => move(index, index - 1)} aria-label={`Naikkan ${BLOCK_NAMES[id]}`}>Naik</Button>
          <Button type="button" variant="ghost" size="sm" disabled={index === value.length - 1} onClick={() => move(index, index + 1)} aria-label={`Turunkan ${BLOCK_NAMES[id]}`}>Turun</Button>
        </div>
      </li>
    ))}
    <li className="sr-only" aria-live="polite">{announcement}</li>
  </ol>;
}

export function PageEditor({ value, setValue, rows, errors, onUploading }) {
  const [group, setGroup] = useState("masthead");
  const [rubric, setRubric] = useState("berita");
  const update = (name, next) => setValue((previous) => ({ ...previous, [name]: next }));
  const texts = useMemo(() => findRedundancy([
    { path: "intro", label: "Pengantar", text: value.masthead.intro },
    { path: "banner", label: "Banner", text: value.banner.body },
    ...RUBRIC_KEYS.map((id) => ({ path: id, label: value.rubrics[id].label, text: value.rubrics[id].description })),
    ...value.closing.links.map((link, index) => ({ path: `link-${index}`, label: link.label, text: link.body })),
  ])[0], [value]);
  const moveRubric = (id, step) => {
    const order = [...value.rubricOrder];
    const i = order.indexOf(id);
    [order[i], order[i + step]] = [order[i + step], order[i]];
    update("rubricOrder", order);
  };

  return <div className="space-y-10">
    <section aria-labelledby="warta-blocks" className="max-w-4xl">
      <h2 id="warta-blocks" className="mb-4 font-serif text-2xl text-navy">Susunan halaman</h2>
      <BlockOrder value={value.blocks} onChange={(next) => update("blocks", next)} />
    </section>
    {texts && <Banner variant="warning" title="Periksa pengulangan">{texts.a.label} dan {texts.b.label} memuat kalimat serupa.</Banner>}
    <section aria-labelledby="warta-content-fields" className="grid gap-7 border-t border-line pt-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <div>
        <h2 id="warta-content-fields" className="mb-3 font-serif text-xl text-navy">Isi dan pengaturan</h2>
        <div className="flex flex-wrap gap-1.5 lg:flex-col">
          {Object.entries(WARTA_GROUPS).map(([id, label]) => (
            <button key={id} aria-pressed={group === id} type="button" onClick={() => setGroup(id)}
              className={`rounded-md px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-maroon ${group === id ? "bg-maroon text-white" : "text-navy hover:bg-cream-2"}`}>
              {label}{errors[id] && <span className="ml-1" aria-label="Perlu diperiksa"> *</span>}
            </button>
          ))}
        </div>
      </div>
      <div key={group} className="min-w-0 space-y-5">
        <h3 className="font-serif text-xl text-navy">{WARTA_GROUPS[group]}</h3>
        {errors[group] && <Banner variant="danger">{errors[group]}</Banner>}
        {group === "rubrics" ? <>
          <div className="flex flex-wrap gap-2">
            {value.rubricOrder.map((id, i) => <div key={id} className="flex items-center gap-1 rounded-md border border-line p-1">
              <Button variant={rubric === id ? "navy" : "ghost"} type="button" size="sm" onClick={() => setRubric(id)} aria-pressed={rubric === id}>{value.rubrics[id].label || id}</Button>
              <Button variant="ghost" type="button" size="sm" disabled={i === 0} onClick={() => moveRubric(id, -1)} aria-label={`Majukan rubrik ${value.rubrics[id].label || id}`}>Maju</Button>
              <Button variant="ghost" type="button" size="sm" disabled={i === value.rubricOrder.length - 1} onClick={() => moveRubric(id, 1)} aria-label={`Mundurkan rubrik ${value.rubrics[id].label || id}`}>Mundur</Button>
            </div>)}
          </div>
          <GroupFields key={rubric} group="rubrics" value={value.rubrics[rubric]} rows={rows} onUploading={onUploading}
            update={(key, next) => update("rubrics", { ...value.rubrics, [rubric]: { ...value.rubrics[rubric], [key]: next } })} />
        </> : <GroupFields group={group} value={value[group]} rows={rows} onUploading={onUploading}
          update={(key, next) => setValue((previous) => ({ ...previous, [group]: { ...previous[group], [key]: next } }))} />}
      </div>
    </section>
  </div>;
}
