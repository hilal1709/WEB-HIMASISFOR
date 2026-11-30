import { LECTURERS } from "./dosen-content";

export const CURTAIN_KEY = "sisfor:curtain:berita";
export const BANNER_KEY = "sisfor:banner:berita";
export const TZ = "Asia/Jakarta";
export const MODES = { luring: "Luring", daring: "Daring", hibrid: "Hibrid" };

/* ---------------- util ---------------- */

export const slugify = (s = "") =>
  String(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);

/** Perkiraan menit baca (± 200 kata/menit), minimal 1. */
export function readMinutes(text = "") {
  const words = String(text).replace(/[#>*_`!\[\]()-]/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

const fmt = (opts) => new Intl.DateTimeFormat("id-ID", { timeZone: TZ, ...opts });
export const fmtDate = (d) => (d ? fmt({ day: "numeric", month: "long", year: "numeric" }).format(new Date(d)) : "");
export const fmtShort = (d) => (d ? fmt({ day: "2-digit", month: "short" }).format(new Date(d)) : "");
export const fmtWeekday = (d) => (d ? fmt({ weekday: "long" }).format(new Date(d)) : "");
export const fmtTime = (d) => (d ? fmt({ hour: "2-digit", minute: "2-digit" }).format(new Date(d)).replace(":", ".") : "");

/** Bagian tanggal (WIB) untuk lembar kalender. */
export function dateParts(d) {
  const parts = Object.fromEntries(
    fmt({ day: "numeric", month: "long", year: "numeric", weekday: "long" })
      .formatToParts(new Date(d))
      .map((p) => [p.type, p.value])
  );
  return { day: parts.day, month: parts.month, year: parts.year, weekday: parts.weekday };
}

/** Kunci bulan "YYYY-MM" (WIB). */
export function monthKey(d) {
  const p = Object.fromEntries(fmt({ year: "numeric", month: "2-digit" }).formatToParts(new Date(d)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}`;
}

/** Edisi koran = jumlah tulisan terbit; tanggal edisi = tulisan terbaru. Tidak dikarang. */
export function edition(posts) {
  const latest = posts.reduce((a, p) => (!a || new Date(p.publishedAt) > new Date(a) ? p.publishedAt : a), null);
  return { number: posts.length, date: latest };
}

/** Penulis yang cocok dengan dosen → foto & tautan profil. */
export function authorInfo(name) {
  if (!name) return null;
  const n = name.toLowerCase();
  const l = LECTURERS.find((x) => n.includes(x.name.toLowerCase().replace(/^dr\.?\s*/, "").split(" ")[0]));
  return l ? { photo: l.photo, slug: l.slug, initials: l.initials } : null;
}

/* ---------------- normalisasi ---------------- */

export function normalizePost(p) {
  const content = p.content ?? "";
  const author = authorInfo(p.author);
  const firstParagraph = content.replace(/[#>*_`]/g, "").split(/\n\s*\n/).find((x) => x.trim() && !x.trim().startsWith("!"))?.trim() ?? "";
  const excerpt = p.excerpt?.trim() ?? "";
  return {
    id: p.id ?? null,
    slug: p.slug,
    type: p.type === "artikel" ? "artikel" : "berita",
    title: p.title,
    excerpt: excerpt || firstParagraph.slice(0, 180),
    deck: firstParagraph === excerpt ? "" : excerpt,
    content,
    cover: p.cover || null,
    coverAlt: p.editorial?.coverAlt ?? "",
    category: p.category || "Kegiatan",
    author: p.author || "Redaksi Warta SISFOR",
    authorRole: p.authorRole || null,
    authorPhoto: p.editorial ? p.editorial.authorPhoto : author?.photo ?? null,
    authorLink: p.editorial ? p.editorial.authorLink : (author?.slug ? `/dosen#dosen-${author.slug}` : null),
    seoTitle: p.editorial?.seoTitle ?? "",
    seoDescription: p.editorial?.seoDescription ?? "",
    featured: !!p.featured,
    publishedAt: new Date(p.publishedAt ?? p.createdAt ?? Date.now()).toISOString(),
    readMinutes: readMinutes(content),
    updatedAt: new Date(p.updatedAt ?? p.publishedAt ?? p.createdAt ?? Date.now()).toISOString(),
  };
}

export function normalizeEvent(e) {
  return {
    id: e.id ?? null,
    slug: e.slug,
    title: e.title,
    summary: e.summary || "",
    content: e.content || "",
    category: e.category || "Akademik",
    startAt: new Date(e.startAt).toISOString(),
    endAt: e.endAt ? new Date(e.endAt).toISOString() : null,
    place: e.place,
    mode: MODES[e.mode] ? e.mode : "luring",
    link: e.link || null,
    registerUrl: e.registerUrl || null,
    cover: e.cover || null,
    coverAlt: e.editorial?.coverAlt ?? "",
  };
}
