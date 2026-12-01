import { PMB_URL, FOOTER } from "./home-content.js";
import { fillKontak } from "./kontak-cms/copy.js";

export const CURTAIN_KEY = "sisfor:curtain:kontak";
export const BANNER_KEY = "sisfor:banner:kontak";
export const DRAFT_KEY = "sisfor:kontak:draf";

export const MAP_QUERY = "Universitas Internasional Semen Indonesia";
export const ADDRESS = FOOTER.address;

/** Meja tujuan di papan sambung. */
export const DESKS = [
  { key: "pmb", name: "Panitia PMB UISI", handles: "Jalur masuk, biaya, dan jadwal seleksi", sample: true },
  { key: "sekretariat", name: "Sekretariat Prodi", handles: "Administrasi, jadwal, dan data mahasiswa maupun alumni", sample: true },
  { key: "kaprodi", name: "Kaprodi & Koordinator Kerja Sama", handles: "Kemitraan riset, magang, dan rekrutmen lulusan", sample: true },
  { key: "humas", name: "Tim Publikasi Prodi", handles: "Liputan, undangan narasumber, dan konten media sosial", sample: true },
];

/** Colokan topik → meja. `link` = jalan pintas resmi bila urusannya sudah punya halaman sendiri. */
export const TOPICS = [
  { key: "pmb", label: "Pendaftaran mahasiswa baru", desk: "pmb", link: { href: PMB_URL, label: "Buka portal PMB", external: true } },
  { key: "akademik", label: "Akademik & administrasi", desk: "sekretariat", link: { href: "/layanan-akademik", label: "Ajukan surat lewat Layanan Akademik" } },
  { key: "industri", label: "Kerja sama & magang industri", desk: "kaprodi", link: { href: "/magang", label: "Lihat program magang" } },
  { key: "media", label: "Media & publikasi", desk: "humas" },
  { key: "alumni", label: "Alumni & tracer study", desk: "sekretariat" },
];

export const ROLES = ["Calon mahasiswa", "Orang tua / wali", "Mahasiswa", "Alumni", "Mitra industri", "Media", "Lainnya"];

export const LIMITS = { name: 80, message: 1200, minMessage: 20 };

/** Nomor WA → format internasional tanpa "+" (08xx → 628xx). */
export const waNumber = (v) => {
  const d = String(v ?? "").replace(/\D/g, "");
  if (!d) return "";
  return d.startsWith("0") ? `62${d.slice(1)}` : d;
};

export const deskOf = (key, desks) => desks.find((d) => d.key === key);

/** Menyusun isi surat (teks polos) — dipakai untuk mailto, WhatsApp, dan salin. */
export function letterDate(copy, date) {
  const formatted = date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  return fillKontak(copy.date, { date: formatted });
}

export function composeLetter({ copy, desk, topic, name, role, email, message, date }) {
  const sender = name.trim();
  const replyEmail = email.trim();
  return fillKontak(copy.body, {
    dateLine: letterDate(copy, date), salutation: copy.salutation, desk: desk.name,
    institution: copy.institution, subjectLabel: copy.subjectLabel, topic: topic.label,
    message: message.trim(), closing: copy.closing, name: sender, role, email: replyEmail,
    reply: [role, replyEmail].filter(Boolean).join(" · "),
  }).trimEnd();
}

export const letterSubject = (copy, topic) => fillKontak(copy.subject, { topic: topic.label });
