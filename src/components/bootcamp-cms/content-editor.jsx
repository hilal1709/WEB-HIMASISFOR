"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ART, PAGE_BLOCKS, PROJECT_PARTS } from "@/lib/bootcamp-cms/schema";
import { FormBuilder } from "./form-builder";
import { Field, Fields, RecordList, newId, makeSlug } from "./fields";

export const CHANNELS = { closed: "Ditutup", link: "Tautan eksternal", form: "Formulir website" };
export const MODE_LABELS = { bootcamp: "Bootcamp", course: "Course" };
const mediaOptions = (assets) => [["", "Pakai bawaan / kosong"], ...assets];
const terms = (items) => [["", "Pilih"], ...items.map((item) => [item.key, item.label || item.key])];
const choice = (keys) => keys.map((key) => [key, key.replaceAll("-", " ")]);
const names = {
  page: "Loader dan label contoh", hero: "Pembuka", banner: "Banner", catalog: "Katalog bootcamp", courseCatalog: "Katalog course",
  syllabus: "Silabus", mentors: "Mentor", certificate: "Sertifikat", pricing: "Biaya", plan: "Rencana belajar",
  cohortModal: "Detail bootcamp", courseModal: "Detail course", closing: "Penutup",
};
const textLabel = (key) => key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase());

export function ProgramEditor({ kind, program, area, value, onChange, published, assets }) {
  const bootcamp = kind === "bootcamp";
  const set = (key, content) => onChange({ ...program, [key]: content });
  if (area === "registration") {
    const change = (registration) => set("registration", registration);
    return <div className="space-y-6">
      <Fields object={program.registration} onChange={change} fields={[
        ["mode", "Cara mendaftar", "select", Object.entries(CHANNELS)],
        ...(program.registration.mode === "link" ? [["href", "URL pendaftaran", "url"]] : []),
      ]} />
      {program.registration.mode === "form" && <FormBuilder program={program} onChange={(form) => change({ ...program.registration, form })} />}
    </div>;
  }
  if (area === "syllabus") return bootcamp ? (
    <div className="space-y-7">
      <Field label="Syarat (satu per baris)" type="area" value={program.needs.join("\n")} onChange={(input) => set("needs", input.split("\n"))} />
      <RecordList title="Silabus per minggu" itemLabel="minggu" records={program.plan} onChange={(list) => set("plan", list)} create={() => ({ t: "", can: "" })}>
        {(record, update) => <Fields object={record} onChange={update} fields={[["t", "Topik"], ["can", "Capaian", "area"]]} />}
      </RecordList>
      <RecordList title="Tahap proyek" itemLabel="tahap" records={program.build} onChange={(list) => set("build", list)} create={() => ({ w: 1, part: "stamp", label: "" })}>
        {(record, update) => <Fields object={record} onChange={update} fields={[
          ["w", "Minggu", "number"], ["part", "Bagian artefak", "select", choice(PROJECT_PARTS)], ["label", "Label pada artefak"],
        ]} />}
      </RecordList>
    </div>
  ) : (
    <RecordList title="Pelajaran" itemLabel="pelajaran" records={program.lessons} onChange={(list) => set("lessons", list)} create={() => ({ t: "", min: 15 })}>
      {(record, update) => <Fields object={record} onChange={update} fields={[["t", "Judul pelajaran"], ["min", "Durasi (menit)", "number"]]} />}
    </RecordList>
  );
  return <Fields object={program} onChange={(data) => onChange({
    ...data, slug: !published && data.title !== program.title && (!program.slug || makeSlug(program.title) === program.slug) ? makeSlug(data.title) : data.slug,
  })} fields={[
    ["title", "Judul program"], ["slug", "Slug", "text", undefined, published, published ? "Dipakai oleh tautan yang sudah terbit." : "Huruf kecil, angka, dan tanda hubung."],
    ["lead", "Ringkasan", "area"], [bootcamp ? "track" : "topic", "Topik", "select", terms(value.tracks)],
    ["cover", "URL sampul"], ["coverAlt", "Teks alternatif sampul"],
    ["visible", "Tampilkan di katalog", "bool", undefined, program.archived], ["sample", "Tandai sebagai contoh", "bool"],
    ...(bootcamp ? [
      ["start", "Mulai", "date"], ["weeks", "Durasi (minggu)", "number"], ["hours", "Jam per minggu", "number"],
      ["seats", "Kuota", "number"], ["seatsLeft", "Sisa kursi", "number"], ["format", "Format"],
      ["project", "Nama proyek akhir"], ["sksOverride", "Estimasi SKS manual", "number", undefined, false, "Kosong mengikuti aturan Konversi SKS."],
      ["illustration", "Ilustrasi Lottie", "select", mediaOptions(assets)],
    ] : [
      ["level", "Level", "select", terms(value.levels)], ["hours", "Durasi total (jam)", "number"], ["perWeek", "Saran jam per minggu", "number"],
      ["certified", "Tampilkan status bersertifikat", "bool"], ["trial", "Tandai pelajaran pertama sebagai contoh", "bool"], ["trialHref", "Tautan pelajaran contoh"],
    ]),
  ]} />;
}

function TermsEditor({ name, title, value, set, assets }) {
  const extra = name === "tracks" ? [["short", "Label ringkas"], ["lottie", "Ilustrasi", "select", mediaOptions(assets)], ["art", "Gaya sampul", "select", choice(ART)]]
    : name === "pace" ? [["min", "Jam minimum", "number"], ["max", "Jam maksimum", "number"]] : [];
  return <RecordList title={title} itemLabel={title.toLowerCase()} records={value[name]} onChange={(items) => set(name, items)}
    create={() => ({ key: newId(), label: "", short: "", art: "dev", lottie: "", min: 0, max: 200 })}>
    {(entry, update) => <Fields object={entry} onChange={update} fields={[["label", "Label"], ...extra]} />}
  </RecordList>;
}

export function PageEditor({ value, onChange, assets }) {
  const [panel, setPanel] = useState("general");
  const set = (key, next) => onChange({ ...value, [key]: next });
  const panels = [["general", "Pembuka dan SEO"], ["taxonomy", "Filter katalog"], ["mentor", "Mentor"], ["pricing", "Biaya"], ["links", "Sertifikat dan penutup"], ["copy", "Label dan pesan"]];
  return <div className="space-y-7">
    <div className="flex flex-wrap gap-2 border-b border-line pb-4">
      {panels.map(([key, label]) => <Button key={key} size="sm" variant={panel === key ? "navy" : "outline-navy"} aria-pressed={panel === key} onClick={() => setPanel(key)}>{label}</Button>)}
    </div>
    {panel === "general" && <div className="space-y-7">
      <Fields object={value.metadata} onChange={(data) => set("metadata", data)} fields={[["title", "Judul SEO"], ["image", "URL gambar berbagi"], ["description", "Deskripsi SEO", "area"]]} />
      <Fields object={value.intro} onChange={(data) => set("intro", data)} fields={[["bootcamp", "Pengantar Bootcamp", "area"], ["course", "Pengantar Course", "area"]]} />
      <section className="space-y-3 border-t border-line pt-4">
        <h3 className="font-serif text-xl">Section yang tampil</h3>
        <Fields object={value.sections} onChange={(data) => set("sections", data)} fields={Object.entries(PAGE_BLOCKS).map(([key, label]) => [key, label, "bool"])} />
      </section>
      <section className="space-y-3 border-t border-line pt-4">
        <h3 className="font-serif text-xl">Pengumuman</h3>
        <Fields object={value.notice} onChange={(data) => set("notice", data)} fields={[
          ["title", "Judul banner", "text", undefined, false, "{title} diganti dengan nama kohort saat opsi judul otomatis aktif."],
          ["targetSlug", "Kohort yang dibuka", "select", [["", "Kohort berikutnya"], ...value.bootcamps.filter((item) => item.visible && !item.archived && item.slug).map((item) => [item.slug, item.title || item.slug])]],
          ["body", "Isi banner", "area"], ["autoTitle", "Judul mengikuti kohort", "bool"], ["sample", "Tandai sebagai contoh", "bool"],
        ]} />
      </section>
      <Field label="Batas rencana belajar (jam per minggu)" type="number" value={value.weeklyLimit} onChange={(limit) => set("weeklyLimit", limit)} />
      <Field label="Ilustrasi katalog kosong" value={value.media.empty} options={mediaOptions(assets)} onChange={(empty) => set("media", { ...value.media, empty })} />
    </div>}
    {panel === "taxonomy" && <div className="space-y-7">
      {[["tracks", "Topik"], ["levels", "Level"], ["pace", "Rentang waktu"]].map(([name, title]) => <TermsEditor key={name} {...{ name, title, value, set, assets }} />)}
    </div>}
    {panel === "mentor" && <div className="space-y-7">
      <Field label="Sertakan dosen dari CMS Profil Dosen" type="bool" value={value.mentors.auto} onChange={(auto) => set("mentors", { ...value.mentors, auto })} />
      <RecordList title="Mentor yang dikurasi" itemLabel="mentor" records={value.mentors.items} onChange={(items) => set("mentors", { ...value.mentors, items })} create={() => ({ slug: newId(), name: "", role: "", track: "", quote: "", photo: "", href: "", initials: "", sample: false })}>
        {(record, update) => <Fields object={record} onChange={update} fields={[
          ["name", "Nama"], ["role", "Peran"], ["track", "Topik", "select", terms(value.tracks)], ["initials", "Inisial"],
          ["photo", "Foto mentor", "image"], ["href", "Tautan profil"], ["quote", "Kutipan", "area"], ["sample", "Tandai sebagai contoh", "bool"],
        ]} />}
      </RecordList>
    </div>}
    {panel === "pricing" && <div className="space-y-7">
      <TermsEditor name="audiences" title="Audiens" {...{ value, set, assets }} />
      <RecordList title="Paket biaya" itemLabel="paket" records={value.tiers} onChange={(items) => set("tiers", items)}
        create={() => ({ key: newId(), name: "", note: "", label: "", action: "none", href: "", popular: false, sample: false, prices: {}, items: [] })}>
        {(record, update) => <>
          <Fields object={record} onChange={update} fields={[
            ["name", "Nama paket"], ["note", "Satuan biaya"], ["popular", "Sorot paket", "bool"], ["sample", "Tandai sebagai contoh", "bool"],
            ["action", "Tujuan tombol", "select", [["none", "Sembunyikan tombol"], ["bootcamp", "Kohort berikutnya"], ["course", "Katalog course"], ["link", "Tautan"]]],
            ["label", "Teks tombol"], ...(record.action === "link" ? [["href", "URL tombol"]] : []),
          ]} />
          <Fields object={record.prices} onChange={(prices) => update({ ...record, prices })} fields={value.audiences.map((audience) => [audience.key, `Harga · ${audience.label}`, "number", undefined, false, "0 untuk gratis. Kosong untuk hubungi kami."])} />
          <RecordList title="Rincian paket" itemLabel="rincian" records={record.items} onChange={(items) => update({ ...record, items })} create={() => ["", ""]}>
            {(item, change) => <Fields object={{ label: item[0], value: item[1] }} onChange={(entry) => change([entry.label, entry.value])} fields={[["label", "Nama rincian"], ["value", "Isi"]]} />}
          </RecordList>
        </>}
      </RecordList>
    </div>}
    {panel === "links" && <div className="space-y-7">
      <Fields object={value.certificate} onChange={(next) => set("certificate", next)} fields={[["issuer", "Penerbit sertifikat"], ["prefix", "Awalan kode sertifikat"], ["link", "Tautan konversi"], ["showSks", "Tampilkan estimasi SKS", "bool"]]} />
      <Fields object={value.media} onChange={(next) => set("media", next)} fields={[["certificate", "Ilustrasi sertifikat", "select", mediaOptions(assets)], ["closing", "Ilustrasi penutup", "select", mediaOptions(assets)]]} />
      <RecordList title="Tautan penutup" itemLabel="tautan" records={value.links} onChange={(links) => set("links", links)} create={() => ({ id: newId(), title: "", href: "", kicker: "" })}>
        {(entry, update) => <Fields object={entry} onChange={update} fields={[["title", "Judul tautan"], ["href", "URL"], ["kicker", "Label pengantar"]]} />}
      </RecordList>
    </div>}
    {panel === "copy" && <section className="divide-y divide-line">
      {Object.entries(value.copy).map(([area, group]) => <details key={area} className="py-3">
        <summary className="cursor-pointer py-2 font-serif text-lg text-navy">{names[area] ?? textLabel(area)}</summary>
        <div className="pb-2 pt-4">
          <Fields object={group} onChange={(next) => set("copy", { ...value.copy, [area]: next })} fields={Object.entries(group).map(([key, text]) => [
            key, textLabel(key), text.length > 60 ? "area" : "text", undefined, false,
            text.includes("{") ? [...new Set(text.match(/\{\w+\}/g))].join(" · ") : undefined,
          ])} />
        </div>
      </details>)}
    </section>}
  </div>;
}
