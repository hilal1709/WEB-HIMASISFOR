import { slugify } from "./berita-content";
import { safeWartaImage, safeWartaLink } from "./warta-config";

export const WARTA_KINDS = ["berita", "artikel", "agenda"];
export const wartaModel = (kind) => kind === "agenda" ? "event" : "post";
const string = (value, size = 600) => typeof value === "string" ? value.trim().slice(0, size) : "";
const date = (value) => typeof value === "string" && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : "";
const link = (value, validator) => validator(value) ? string(value) : "";

export function wartaItem(kind, input = {}) {
  const editorial = input?.editorial ?? {};
  const cover = link(input?.cover, safeWartaImage);
  const authorPhoto = link(editorial.authorPhoto, safeWartaImage);
  const data = {
    title: string(input?.title, 200),
    slug: slugify(string(input?.slug, 120)),
    category: string(input?.category, 40),
    content: string(input?.content, kind === "agenda" ? 20000 : 60000),
    cover,
    editorial: { coverAlt: string(editorial.coverAlt, 180) },
  };
  if (kind === "agenda") {
    return {
      ...data, summary: string(input?.summary, 400), startAt: date(input?.startAt), endAt: date(input?.endAt),
      place: string(input?.place, 160), mode: ["luring", "daring", "hibrid"].includes(input?.mode) ? input.mode : "luring",
      link: link(input?.link, safeWartaLink), registerUrl: link(input?.registerUrl, safeWartaLink),
    };
  }
  return {
    ...data, excerpt: string(input?.excerpt, 400), author: string(input?.author, 120), authorRole: string(input?.authorRole, 120),
    featured: input?.featured === true, publishedAt: date(input?.publishedAt),
    editorial: {
      ...data.editorial, authorPhoto, authorLink: link(editorial.authorLink, safeWartaLink),
      seoTitle: string(editorial.seoTitle, 160), seoDescription: string(editorial.seoDescription, 300),
    },
  };
}

export function wartaItemErrors(kind, raw, value, publishing) {
  const errors = {};
  if (raw?.cover && !safeWartaImage(raw.cover)) errors.cover = "Gunakan URL gambar atau path media situs.";
  if (raw?.editorial?.authorPhoto && !safeWartaImage(raw.editorial.authorPhoto)) errors.authorPhoto = "Alamat foto penulis tidak valid.";
  if (raw?.editorial?.authorLink && !safeWartaLink(raw.editorial.authorLink)) errors.authorLink = "Tautan penulis tidak valid.";
  for (const key of ["link", "registerUrl"]) {
    if (raw?.[key] && !safeWartaLink(raw[key])) errors[key] = "Tautan tidak valid.";
  }
  for (const key of ["startAt", "endAt", "publishedAt"]) {
    if (raw?.[key] && !value[key]) errors[key] = "Tanggal tidak valid.";
  }
  if (!publishing) return errors;
  if (!value.title) errors.title = "Isi judul.";
  if (!value.category) errors.category = "Pilih atau isi kategori.";
  if (kind === "agenda") {
    if (!value.startAt) errors.startAt = "Isi waktu mulai.";
    if (!value.place) errors.place = "Isi lokasi atau platform.";
    if (value.endAt && value.startAt && value.endAt < value.startAt) errors.endAt = "Waktu selesai harus sesudah mulai.";
  } else if (!value.content) errors.content = "Isi naskah.";
  return errors;
}

// The editor displays WIB even when the admin's device uses another time zone.
export function dateInputWib(value) {
  return value ? new Date(Date.parse(value) + 7 * 3600_000).toISOString().slice(0, 16) : "";
}

export function parseInputWib(value) {
  return value ? new Date(`${value}:00+07:00`).toISOString() : "";
}
