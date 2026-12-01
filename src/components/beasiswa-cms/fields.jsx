"use client";

import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const newId = () => crypto.randomUUID();
export const optionPairs = (choices) => choices.map(({ key, label }) => [key, label]);
export const editAt = (items, index, value) => items.map((item, i) => i === index ? value : item);

export function moveAt(items, index, offset) {
  const to = index + offset;
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

const control = "min-h-10 w-full min-w-0 rounded-md border border-navy/25 bg-white px-3 py-2 text-sm text-navy focus-visible:border-maroon focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-maroon/25 disabled:bg-cream disabled:opacity-70";

export function Field({ label, value, onChange, options, rows, hint, className, disabled, ...props }) {
  const id = useId();
  const bind = { id, value: value ?? "", onChange: (event) => onChange(event.target.value), disabled, "aria-describedby": hint ? `${id}-hint` : undefined, ...props };
  return (
    <div className={cn("block min-w-0 space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-semibold text-navy">{label}</label>
      {options ? <select className={control} {...bind}>{options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select>
        : rows ? <Textarea {...bind} rows={rows} className={cn(control, "min-h-0 resize-y")} /> : <Input {...bind} className={control} />}
      {hint && <span id={`${id}-hint`} className="block text-xs leading-relaxed text-navy/70">{hint}</span>}
    </div>
  );
}

export function Toggle({ checked, onChange, children }) {
  return <label className="flex min-h-9 items-center gap-2.5 text-sm font-medium text-navy">
    <input type="checkbox" checked={Boolean(checked)} onChange={(event) => onChange(event.target.checked)} className="size-4 shrink-0 accent-maroon focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maroon" />{children}
  </label>;
}

export function Move({ index, length, onMove, label }) {
  return <span className="inline-flex shrink-0 items-center gap-1">
    <Button type="button" variant="ghost" size="sm" disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Naikkan ${label}`}>Naik</Button>
    <Button type="button" variant="ghost" size="sm" disabled={index === length - 1} onClick={() => onMove(1)} aria-label={`Turunkan ${label}`}>Turun</Button>
  </span>;
}

const labels = {
  title: "Judul", description: "Deskripsi", body: "Isi", curtainTitle: "Judul animasi pembuka", curtainAccent: "Aksen judul pembuka",
  curtainLabel: "Label animasi pembuka", loading: "Pesan memuat", sample: "Penanda contoh", coverage: "Cakupan UKT", coverageLiving: "Cakupan dengan biaya hidup",
  extraLiving: "Label biaya hidup", shortLiving: "Label singkat biaya hidup", showDetails: "Aksi rincian", save: "Aksi simpan", saved: "Status tersimpan",
  undo: "Aksi batalkan", close: "Aksi tutup", today: "Hari ini", breadcrumb: "Label navigasi halaman", home: "Tautan beranda", services: "Induk navigasi",
  current: "Halaman aktif", empty: "Pesan kosong", mascotText: "Ucapan Elvo", choose: "Aksi pilih", check: "Aksi cek kelayakan", schedule: "Aksi lihat jadwal",
  minimum: "Label kontrol ambang", minimumValue: "Nilai ambang", below: "Status di bawah ambang", legend: "Keterangan pin", total: "Ringkasan jumlah", reset: "Aksi turunkan ambang",
  passport: "Judul paspor", profile: "Judul data pemegang", ipk: "Label IPK", scale: "Petunjuk skala IPK", semester: "Label semester", income: "Label penghasilan",
  achievement: "Label prestasi", kelas: "Label kelas", lowIpk: "Judul peringatan IPK", lowIpkBody: "Isi peringatan IPK", privacy: "Pesan privasi paspor",
  clear: "Aksi kosongkan", clearTitle: "Judul konfirmasi hapus", clearBody: "Isi konfirmasi hapus", clearConfirm: "Aksi konfirmasi hapus", mrz: "Kode di tepi paspor",
  visa: "Judul visa", waiting: "Pesan sebelum pengecekan", layak: "Status layak", hampir: "Status hampir layak", belum: "Status belum layak", unchecked: "Status belum dicek",
  result: "Ringkasan hasil", ruleIpk: "Syarat IPK", gapIpk: "Pesan kekurangan IPK", ruleSemester: "Syarat semester", laterSemester: "Pesan semester belum sampai",
  maxSemester: "Pesan batas semester", ruleIncome: "Syarat penghasilan", gapIncome: "Pesan penghasilan di atas batas", ruleAchievement: "Syarat prestasi",
  gapAchievement: "Pesan kekurangan prestasi", ruleClass: "Syarat kelas", gapClass: "Pesan kelas tidak sesuai", previous: "Aksi sebelumnya", next: "Aksi berikutnya",
  dial: "Label dial", open: "Status sedang buka", upcoming: "Status akan buka", closeSoon: "Keterangan sisa waktu tutup", openSoon: "Keterangan sisa waktu buka",
  instruction: "Petunjuk penggunaan", shortOpen: "Hitung mundur buka", shortClose: "Hitung mundur tutup", period: "Label periode pada dial",
  openTitle: "Judul ketika periode buka", nextTitle: "Judul ketika periode belum buka", openBody: "Isi ketika periode buka", nextBody: "Isi ketika periode belum buka",
  remind: "Aksi pengingat", detail: "Aksi lihat rincian", calendarTitle: "Judul acara kalender", dismiss: "Aksi tutup banner", defaultPeriod: "Label periode tanpa nama",
  agreement: "Judul perjanjian", agreementLabel: "Label perjanjian", participants: "Pihak yang terlibat", article: "Label pasal", recipient: "Label penerima",
  documents: "Judul berkas", emptyTitle: "Judul saat kosong", emptyArt: "Deskripsi ilustrasi", emptyBody: "Isi saat kosong", more: "Jumlah kartu tambahan",
  openDate: "Tanggal buka", closeDate: "Tanggal tutup", noSchedule: "Keterangan jadwal belum ada", noDeadline: "Ringkasan tanpa tenggat", nearest: "Ringkasan tenggat terdekat",
  nearestOpen: "Tenggat buka terdekat", nearestClose: "Tenggat tutup terdekat", select: "Aksi pilih program", links: "Judul tautan rujukan", requirements: "Judul syarat",
  checked: "Penanda hasil paspor", external: "Aksi daftar melalui tautan", internal: "Aksi buka formulir", closed: "Pesan pendaftaran ditutup", removed: "Pesan kartu dilepas", contents: "Label isi dompet",
  viewWallet: "Aksi lihat dompet", walletCleared: "Pesan dompet dikosongkan", savedClose: "Pesan kartu tersimpan dengan tenggat tutup", savedOpen: "Pesan kartu tersimpan dengan tenggat buka",
  reminderSaved: "Pesan satu tenggat tersimpan", reminderSavedBody: "Petunjuk kalender satu tenggat", remindersSaved: "Pesan semua tenggat tersimpan",
  remindersSavedBody: "Petunjuk kalender semua tenggat", deadlineMissing: "Judul saat tanggal belum ada", deadlineMissingBody: "Isi saat tanggal belum ada",
  ipkInvalid: "Judul IPK tidak valid", ipkInvalidBody: "Isi IPK tidak valid", passportCleared: "Pesan paspor dihapus", passportClearedBody: "Keterangan paspor dihapus",
  success: "Pesan sukses", submit: "Aksi kirim", returnLabel: "Aksi kembali ke rincian", changed: "Pesan formulir berubah", fileHelp: "Petunjuk unggah",
  step: "Progres bagian", removeFile: "Aksi lepas berkas", retry: "Pesan coba lagi", invalid: "Pesan isian tidak valid", connection: "Pesan koneksi terputus",
  limit: "Pesan batas berkas", sending: "Pesan sedang dikirim", rateLimit: "Pesan terlalu banyak kiriman",
  fileRequired: "Berkas wajib", fileCount: "Jumlah berkas tidak valid", fileType: "Jenis berkas tidak valid", fileContents: "Isi berkas tidak valid",
  consentRequired: "Persetujuan wajib", consentInvalid: "Persetujuan tidak valid", answerRequired: "Isian wajib", choiceInvalid: "Pilihan tidak valid",
  textInvalid: "Teks tidak valid", emailInvalid: "Email tidak valid", phoneInvalid: "Telepon tidak valid", numberInvalid: "Angka tidak valid", dateInvalid: "Tanggal tidak valid",
};

export function TextSet({ defaults, value, onChange, names = {}, headingLines = false }) {
  return <div className="grid min-w-0 items-start gap-x-6 gap-y-4 md:grid-cols-2">
    {Object.entries(defaults).map(([key, original]) => {
      const template = String(original);
      const variables = [...new Set(template.match(/\{[a-z]+\}/gi) ?? [])];
      const multi = template.length > 85 || template.includes("\n") || ["description", "body"].includes(key);
      const hint = variables.length ? variables.join(" · ") : headingLines && template.includes("\n") ? "Baris kedua memakai huruf miring." : undefined;
      return <Field key={key} label={names[key] ?? labels[key] ?? key} value={value[key]} onChange={(text) => onChange({ ...value, [key]: text })}
        rows={multi ? 3 : undefined} hint={hint} className={multi ? "md:col-span-2" : undefined} />;
    })}
  </div>;
}
