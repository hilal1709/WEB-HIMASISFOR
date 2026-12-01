"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import { Button } from "@/components/ui/button";
import { SpotlightCard } from "@/components/aceternity/spotlight-card";
import { Flip } from "@/lib/scroll";
import { prefersReducedMotion } from "@/lib/motion";
import { BEASISWA_ART, BEASISWA_POSES, COPY, SECTIONS } from "@/lib/beasiswa-cms/copy";
import { cn } from "@/lib/utils";
import { editAt, Field, Move, moveAt, newId, TextSet, Toggle } from "./fields";
import styles from "./workspace.module.css";

const choiceGroups = { kind: "Kategori beasiswa", income: "Rentang penghasilan", achievement: "Tingkat prestasi", kelas: "Kelas" };

export function ChoiceEditor({ group, choices, onChange }) {
  return <details className="border-t border-line py-3">
    <summary className="cursor-pointer text-sm font-semibold text-navy">{choiceGroups[group]}</summary>
    <div className="mt-3 space-y-3">
      {["income", "achievement"].includes(group) && <p className="text-sm text-navy/70">Urutkan dari tingkat terendah ke tertinggi.</p>}
      {choices.map((option, index) => <div key={option.key} className="flex flex-wrap items-end gap-2">
        <Field className="min-w-36 flex-1" label={`Pilihan ${index + 1}`} value={option.label} onChange={(label) => onChange(editAt(choices, index, { ...option, label }))} />
        <Move index={index} length={choices.length} label={option.label || `pilihan ${index + 1}`} onMove={(offset) => onChange(moveAt(choices, index, offset))} />
        <Button size="sm" variant="ghost" type="button" onClick={() => onChange(choices.filter((_, i) => i !== index))} aria-label={`Hapus ${option.label || `pilihan ${index + 1}`}`}>Hapus</Button>
      </div>)}
      <Button variant="outline-navy" size="sm" type="button" onClick={() => onChange([...choices, { key: newId(), label: "" }])}>Tambah pilihan</Button>
    </div>
  </details>;
}

function Links({ items, onChange, note }) {
  return <div className="space-y-4">
    <h3 className="text-sm font-semibold text-navy">Tautan rujukan</h3>
    {items.map((link, index) => <div key={index} className="grid gap-3 border-b border-line pb-4 sm:grid-cols-2">
      {[["label", "Judul tautan"], ["href", "Alamat URL"], ...(note ? [["note", "Keterangan"]] : [])].map(([key, label]) => (
        <Field key={key} label={label} value={link[key]} onChange={(value) => onChange(editAt(items, index, { ...link, [key]: value }))} />
      ))}
      <div className="flex items-end justify-end gap-1">
        <Move index={index} length={items.length} label={link.label || `tautan ${index + 1}`} onMove={(offset) => onChange(moveAt(items, index, offset))} />
        <Button variant="ghost" type="button" size="sm" onClick={() => onChange(items.filter((_, i) => i !== index))}>Hapus</Button>
      </div>
    </div>)}
    <Button variant="outline-navy" size="sm" type="button" onClick={() => onChange([...items, { label: "", href: "", note: "" }])}>Tambah tautan</Button>
  </div>;
}

export function PageEditor({ value, onChange }) {
  const [selected, setSelected] = useState("hero");
  const strip = useRef(null);
  const flip = useRef(null);
  const block = value.blocks.find((entry) => entry.key === selected);
  const index = value.blocks.indexOf(block);
  const update = (key, next) => onChange({ ...value, [key]: next });
  const changeCopy = (group, next) => update("copy", { ...value.copy, [group]: next });

  useLayoutEffect(() => {
    if (!flip.current) return;
    const state = flip.current;
    flip.current = null;
    const animation = Flip.from(state, { duration: 0.3, ease: "power2.out" });
    return () => animation.kill();
  }, [value.blocks]);

  const reorder = (offset) => {
    if (!prefersReducedMotion() && strip.current?.offsetWidth) flip.current = Flip.getState(strip.current.querySelectorAll("[data-flip-id]"));
    update("blocks", moveAt(value.blocks, index, offset));
  };

  const thumbnail = (entry) => <button type="button" aria-pressed={entry.key === selected} onClick={() => setSelected(entry.key)}
    className={cn(styles.thumbnail, entry.key === selected && styles.thumbnailActive)}>
    <span data-miniature={entry.key} className={cn(styles.thumbnailArt, !entry.visible && "opacity-45")} aria-hidden="true">
      <span /><span /><span />
    </span>
    <span className="text-sm font-semibold">{SECTIONS[entry.key]}</span>
    {!entry.visible && <span className="text-xs text-navy/70">Disembunyikan</span>}
  </button>;

  return (
    <div className="space-y-7">
      <SpotlightCard as="section" aria-label="Susunan halaman" className={cn(styles.filmstrip, "group")}>
        <span aria-hidden className={styles.spotlight} />
        <div ref={strip} className="hidden grid-cols-6 gap-3 xl:grid">
          {value.blocks.map((entry) => <div key={entry.key} data-flip-id={entry.key}>{thumbnail(entry)}</div>)}
        </div>
        <div className="min-w-0 xl:hidden">
          <Swiper slidesPerView="auto" spaceBetween={10} grabCursor>
            {value.blocks.map((entry) => <SwiperSlide key={entry.key} style={{ width: "9.5rem", height: "auto" }}>{thumbnail(entry)}</SwiperSlide>)}
          </Swiper>
        </div>
      </SpotlightCard>

      <section className={styles.editorSheet} aria-labelledby="beasiswa-block-title">
        <header className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-b border-line pb-4">
          <h2 id="beasiswa-block-title" className="font-serif text-2xl leading-tight">{SECTIONS[selected]}</h2>
          <div className="flex flex-wrap items-center gap-3">
            <Toggle checked={block.visible} onChange={(visible) => update("blocks", editAt(value.blocks, index, { ...block, visible }))}>Tampilkan bagian</Toggle>
            <Move index={index} length={value.blocks.length} label={SECTIONS[selected]} onMove={reorder} />
          </div>
        </header>
        <TextSet defaults={COPY[selected]} value={value.copy[selected]} onChange={(next) => changeCopy(selected, next)} headingLines
          names={selected === "cek" ? { sample: "Aksi gunakan data contoh" } : undefined} />

        {selected === "hero" && <Field label="Pose Elvo" value={value.assets.heroPose} onChange={(heroPose) => update("assets", { ...value.assets, heroPose })}
          options={[["", "Sembunyikan"], ...BEASISWA_POSES.map((pose, i) => [pose, ["Melambaikan tangan", "Percaya diri", "Berpikir", "Bangga", "Jempol", "Tertawa", "Berlari"][i]])]} />}

        {selected === "cek" && <div className="space-y-2 border-t border-line pt-4">
          <div className="mb-4 grid items-end gap-4 sm:grid-cols-2">
            <Field label="Ambang peringatan IPK" type="number" min={0} max={4} step="0.01" value={value.eligibility.warningIpk} onChange={(warningIpk) => update("eligibility", { ...value.eligibility, warningIpk })} />
            <Toggle checked={value.eligibility.showWarning} onChange={(showWarning) => update("eligibility", { ...value.eligibility, showWarning })}>Tampilkan peringatan</Toggle>
          </div>
          {["income", "achievement", "kelas"].map((group) => <ChoiceEditor key={group} group={group} choices={value.choices[group]} onChange={(choices) => update("choices", { ...value.choices, [group]: choices })} />)}
        </div>}

        {selected === "jadwal" && <div className="space-y-5 border-t border-line pt-5">
          <h3 className="font-serif text-xl">Banner pendaftaran</h3>
          <Field label="Mode banner" value={value.notice.mode} onChange={(mode) => update("notice", { ...value.notice, mode })}
            options={[["auto", "Periode terdekat"], ["manual", "Pengumuman khusus"], ["off", "Sembunyikan"]]} />
          {value.notice.mode === "manual" && <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Judul pengumuman" value={value.notice.title} onChange={(title) => update("notice", { ...value.notice, title })} />
            <Field label="Isi pengumuman" value={value.notice.body} onChange={(body) => update("notice", { ...value.notice, body })} rows={3} />
          </div>}
          <details className="border-t border-line pt-3"><summary className="cursor-pointer text-sm font-semibold">Teks banner</summary>
            <div className="mt-4"><TextSet defaults={COPY.banner} value={value.copy.banner} onChange={(next) => changeCopy("banner", next)} /></div>
          </details>
        </div>}

        {selected === "kewajiban" && <Links items={value.obligationsLinks} onChange={(items) => update("obligationsLinks", items)} note />}
        {selected === "dompet" && <>
          <Field label="Ilustrasi dompet kosong" value={value.assets.walletArt} onChange={(walletArt) => update("assets", { ...value.assets, walletArt })}
            options={[["", "Sembunyikan"], ...BEASISWA_ART.map((art, i) => [art, ["Dompet", "Dompet terang", "Kalender", "Mahasiswa"][i]])]} />
          <Links items={value.walletLinks} onChange={(items) => update("walletLinks", items)} />
        </>}
      </section>

      <div className="divide-y divide-line border-y border-line">
        {[["halaman", "SEO dan teks umum"], ["modal", "Modal rincian"], ["toast", "Notifikasi"]].map(([group, label]) => <details key={group} className="bg-white px-4 py-4 sm:px-7">
          <summary className="cursor-pointer text-sm font-semibold text-navy">{label}</summary>
          <div className="mt-4"><TextSet defaults={COPY[group]} value={value.copy[group]} onChange={(next) => changeCopy(group, next)} names={group === "halaman" ? { title: "Judul SEO", description: "Deskripsi SEO" } : undefined} /></div>
        </details>)}
      </div>
    </div>
  );
}
