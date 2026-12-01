"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ASSETS } from "@/lib/kontak-cms/schema";
import { COPY_GROUPS } from "@/lib/kontak-cms/copy";
import { cn } from "@/lib/utils";
import styles from "./workspace.module.css";

export const EDITOR_PANELS = {
  halaman: [
    ["seo", "Identitas halaman", "copy.seo", "layout"],
    ["curtain", "Tirai pemuatan", "copy.curtain", "settings.showCurtain"],
    ["stamp", "Perangko dan cap", "copy.stamp", "settings.showStamp", "settings.showPostmark"],
  ],
  hero: [
    ["hero", "Teks pembuka", "copy.hero"],
    ["hero-assets", "Tautan dan ilustrasi", "settings.homeHref", "assets.elvo", "settings.showAddress"],
  ],
  "papan-sambung": [
    ["topics", "Topik", "topics"],
    ["desks", "Meja tujuan", "desks"],
    ["switchboard", "Teks", "copy.switchboard", "copy.office.sample"],
  ],
  surat: [
    ["channels", "Kanal", "channels"],
    ["form-fields", "Kolom", "limits", "roles", "settings.showRole", "settings.showReplyEmail"],
    ["form", "Teks formulir", "copy.form"],
    ["letter", "Templat surat", "copy.letter"],
    ["banner", "Banner", "copy.banner", "banner"],
    ["feedback", "Konfirmasi dan toast", "copy.confirmation", "copy.toast", "assets.stamp", "assets.receipt"],
  ],
  lokasi: [
    ["location", "Alamat dan peta", "office", "settings.showMap", "assets.location"],
    ["office", "Teks lokasi", "copy.office"],
  ],
  "media-sosial": [
    ["socials", "Akun", "socials"],
    ["social", "Teks", "copy.social"],
  ],
};

export function fieldPanel(path) {
  for (const [area, panels] of Object.entries(EDITOR_PANELS)) {
    const panel = panels.find(([, , ...prefixes]) => prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}.`)));
    if (panel) return { area, panel: panel[0] };
  }
  return null;
}

export function updateField(target, path, value) {
  const [key, ...nested] = path;
  const next = nested.length ? updateField(target[key], nested, value) : value;
  return Array.isArray(target) ? target.map((item, index) => index === Number(key) ? next : item) : { ...target, [key]: next };
}

export function moveItem(items, index, offset) {
  const result = items.slice();
  const [item] = result.splice(index, 1);
  result.splice(index + offset, 0, item);
  return result;
}

function Field({ path, label, type = "text", options, long, hint, max, readOnly, value, change, error }) {
  const id = useId();
  const issue = error?.path === path && error.message;
  if (type === "checkbox") {
    return <label className={styles.check} htmlFor={id}>
      <input id={id} type="checkbox" checked={Boolean(value)} onChange={(event) => change(path, event.target.checked)} data-kontak-field={path} />
      <span>{label}</span>
    </label>;
  }
  const props = {
    id, value, name: path, readOnly, "data-kontak-field": path,
    "aria-invalid": issue ? true : undefined,
    "aria-describedby": issue ? "kontak-validation" : hint ? `${id}-hint` : undefined,
    onChange: (event) => {
      const text = event.target.value;
      change(path, type === "number" && text !== "" ? Number(text) : text);
    },
  };
  return (
    <div className={styles.field}>
      <Label htmlFor={id} className="leading-snug text-navy">{label}</Label>
      {options ? <select {...props} className={styles.select}>
        {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select> : long ? <Textarea {...props} rows={3} maxLength={max} className="min-h-24 resize-y bg-white focus-visible:ring-0" /> :
        <Input {...props} type={type} maxLength={max} className="min-h-11 bg-white focus-visible:ring-0" />}
      {!issue && hint && <p id={`${id}-hint`} className={styles.hint}>{hint}</p>}
    </div>
  );
}

const tokenHint = (text) => {
  const tokens = [...new Set(text.match(/\{\w+\}/g) ?? [])];
  return tokens.length ? `Variabel tersedia ${tokens.join(", ")}` : undefined;
};

function CopyFields({ group, field, omit = [] }) {
  return <div className={styles.fields}>
    {COPY_GROUPS[group].filter(([key]) => !omit.includes(key)).map(([key, label, initial, long]) => (
      field(`copy.${group}.${key}`, label, { long, max: long ? 2500 : 300, hint: tokenHint(initial) })
    ))}
  </div>;
}

const ROWS = {
  desks: ["meja", { name: "", handles: "", sample: false }],
  topics: ["topik", { label: "", desk: "", link: { label: "", href: "" } }],
  roles: ["peran", { label: "" }],
  socials: ["akun", { label: "", platform: "", handle: "", href: "", image: "" }],
};

function Entries({ kind, items, value, field, change, error }) {
  const [noun, defaults] = ROWS[kind];
  const errorIndex = error?.path?.startsWith(`${kind}.`) ? Number(error.path.split(".")[1]) : -1;
  const [selected, setSelected] = useState(items[errorIndex]?.key ?? null);

  const add = () => {
    const key = `${noun}-${crypto.randomUUID()}`;
    change(kind, [...items, { key, ...defaults, hidden: false }]);
    setSelected(key);
  };
  const remove = (index) => change(kind, items.filter((_, i) => i !== index));

  return (
    <div className={styles.entries}>
      {items.length === 0 && <p className={styles.hint}>Daftar {noun} kosong.</p>}
      {items.map((item, index) => {
        const at = `${kind}.${index}`;
        const open = selected === item.key;
        const name = item.name || item.label || `${noun[0].toUpperCase()}${noun.slice(1)} baru`;
        return (
          <div key={item.key} className={styles.entry}>
            <button type="button" aria-expanded={open} className={styles.entryToggle} onClick={() => setSelected(open ? null : item.key)}>
              <span className="min-w-0 overflow-hidden text-ellipsis">{name}</span>
              {item.hidden && <span className={styles.hint}>Disembunyikan</span>}
              <svg aria-hidden viewBox="0 0 16 16" fill="none" className={cn("ml-auto size-4 shrink-0 transition-transform motion-reduce:transition-none", open && "rotate-180")}>
                <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </button>
            {open && <div className={styles.entryBody}>
              <div className={styles.fields}>
                {field(`${at}.${kind === "desks" ? "name" : "label"}`, `Nama ${noun}`)}
                {kind === "topics" && <>
                  {field(`${at}.desk`, "Meja tujuan", { options: [["", "Pilih meja"],
                    ...value.desks.map(({ key, name, hidden }) => [key, `${name || "Meja baru"}${hidden ? " · disembunyikan" : ""}`]),
                    ...(item.desk && !value.desks.some(({ key }) => key === item.desk) ? [[item.desk, "Meja dihapus"]] : []),
                  ] })}
                  {field(`${at}.link.label`, "Label tautan rujukan")}
                  {field(`${at}.link.href`, "Alamat tautan rujukan", { max: 2000 })}
                </>}
                {kind === "desks" && <>
                  {field(`${at}.handles`, "Urusan yang ditangani", { long: true, max: 500 })}
                  {field(`${at}.sample`, "Tandai sebagai informasi contoh", { type: "checkbox" })}
                </>}
                {kind === "socials" && <>
                  {field(`${at}.href`, "Tautan akun", { type: "url", max: 2000 })}
                  {field(`${at}.handle`, "Nama pengguna")}
                  {field(`${at}.platform`, "Logo platform", { options: [["", "Polos"], ...ASSETS.social.map((platform) => [platform, platform])] })}
                  {field(`${at}.image`, "URL gambar pengganti", { max: 2000, hint: "Isi jika ingin memakai gambar dari pustaka media." })}
                </>}
                {field(`${at}.hidden`, "Sembunyikan dari publik", { type: "checkbox" })}
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3">
                <Button type="button" variant="outline-navy" size="sm" disabled={index === 0} onClick={() => change(kind, moveItem(items, index, -1))}>Naikkan</Button>
                <Button type="button" variant="outline-navy" size="sm" disabled={index === items.length - 1} onClick={() => change(kind, moveItem(items, index, 1))}>Turunkan</Button>
                <Button type="button" variant="ghost" size="sm" className="ml-auto text-maroon" onClick={() => remove(index)}>Hapus {noun}</Button>
              </div>
            </div>}
          </div>
        );
      })}
      <Button type="button" variant="outline-navy" onClick={add} disabled={items.length >= 50}>Tambah {noun}</Button>
    </div>
  );
}

const ASSET_NAMES = {
  wave: "Melambai", "thumbs-up": "Jempol", confident: "Percaya diri", proud: "Bangga", run: "Berlari", think: "Berpikir", laugh: "Tertawa",
  "/lottie/stamp.json": "Cap", "/lottie/stamp-dark.json": "Cap kontras tinggi",
  "/lottie/envelope-sent.json": "Amplop", "/lottie/envelope-sent-dark.json": "Amplop kontras tinggi",
  location: "Pin lokasi", globe: "Globe", home: "Gedung",
};

export function PanelFields({ panel, value, linked, change, error }) {
  const field = (path, label, options) => <Field key={path} path={path} label={label} {...options}
    value={options?.value ?? path.split(".").reduce((entry, key) => entry?.[key], value) ?? ""}
    change={options?.change ?? change} error={error} />;
  const copy = (group, omit) => <CopyFields group={group} field={field} omit={omit} />;
  const asset = (key, label) => field(`assets.${key}`, label, { options: [["", "Sembunyikan"], ...ASSETS[key].map((id) => [id, ASSET_NAMES[id]])] });
  const toggle = (key, label) => field(key, label, { type: "checkbox" });
  const entries = (kind) => <Entries key={kind} kind={kind} items={value[kind]} value={value} field={field} change={change} error={error} />;

  if (Object.hasOwn(ROWS, panel)) return entries(panel);
  switch (panel) {
    case "hero-assets":
      return <div className={styles.fields}>
        {field("settings.homeHref", "Tujuan tautan beranda", { max: 2000 })}
        {asset("elvo", "Pose Elvo")}
        {toggle("settings.showAddress", "Tampilkan alamat pada amplop pembuka")}
      </div>;
    case "stamp":
      return <>
        <div className={styles.fields}>
          {toggle("settings.showStamp", "Tampilkan perangko")}
          {toggle("settings.showPostmark", "Tampilkan cap pos")}
        </div>
        {copy("stamp")}
      </>;
    case "curtain":
      return <>
        {toggle("settings.showCurtain", "Tampilkan tirai saat masuk halaman")}
        {copy("curtain")}
      </>;
    case "switchboard":
      return <>{copy("switchboard")}{field("copy.office.sample", "Label informasi contoh")}</>;
    case "channels":
      return [["email", "Email"], ["whatsapp", "WhatsApp"]].map(([key, label]) => (
        <fieldset key={key} className={styles.group}>
          <legend>{label}</legend>
          {field(`channels.${key}.mode`, "Sumber kanal", { options: [["layanan", "Ikuti Layanan Akademik"], ["manual", "Atur manual"], ["off", "Nonaktif"]] })}
          {value.channels[key].mode === "manual" && field(`channels.${key}.value`, key === "email" ? "Alamat email" : "Nomor WhatsApp", { type: key === "email" ? "email" : "tel", max: 180 })}
          {value.channels[key].mode === "layanan" && <p className={styles.hint}>{linked[key] || "Kanal belum diisi di Layanan Akademik."}</p>}
        </fieldset>
      ));
    case "form-fields":
      return <>
        <div className={styles.fields}>
          {toggle("settings.showRole", "Tampilkan pilihan peran")}
          {toggle("settings.showReplyEmail", "Tampilkan email balasan")}
          {field("limits.name", "Batas karakter nama", { type: "number" })}
          {field("limits.minMessage", "Minimum karakter isi surat", { type: "number" })}
          {field("limits.message", "Batas karakter isi surat", { type: "number" })}
        </div>
        <fieldset className={styles.group}><legend>Opsi peran</legend>{entries("roles")}</fieldset>
      </>;
    case "banner":
      return <>
        {field("banner.mode", "Kemunculan banner", { options: [["missing", "Saat kedua kanal kosong"], ["always", "Selalu tampil"], ["off", "Sembunyikan"]] })}
        {toggle("banner.dismissible", "Pengunjung dapat menutup banner")}
        {copy("banner")}
      </>;
    case "feedback":
      return <>
        <div className={styles.fields}>
          {asset("stamp", "Animasi cap surat")}
          {asset("receipt", "Ilustrasi modal konfirmasi")}
        </div>
        <fieldset className={styles.group}><legend>Modal konfirmasi</legend>{copy("confirmation")}</fieldset>
        <fieldset className={styles.group}><legend>Toast</legend>{copy("toast")}</fieldset>
      </>;
    case "location":
      return <>
        {field("office.mode", "Sumber ruang dan gedung", { options: [["layanan", "Ikuti Layanan Akademik"], ["manual", "Atur manual"]] })}
        {value.office.mode === "manual" ? <div className={styles.fields}>
          {field("office.room", "Ruang")}
          {field("office.building", "Gedung")}
          {toggle("office.sample", "Tandai sebagai informasi contoh")}
        </div> : <p className={styles.hint}>{[linked.room, linked.building].filter(Boolean).join(", ") || "Lokasi belum diisi di Layanan Akademik."}</p>}
        {field("office.addressLines", "Alamat pos", { long: true, value: value.office.addressLines.join("\n"),
          change: (path, text) => change(path, text.split("\n")), hint: "Satu baris per bagian alamat amplop." })}
        {toggle("settings.showMap", "Tampilkan peta tertanam")}
        {field("office.mapQuery", "Tujuan di Google Maps", { max: 500 })}
        {asset("location", "Ilustrasi lokasi")}
      </>;
    case "office":
      return copy("office", ["sample"]);
    default:
      return copy(panel);
  }
}
