import { AUDIENCES, FILTERS, LEVELS, TRACKS, WEEKLY_LIMIT, mergeBootcamp } from "../bootcamp-content.js";
import { creditEstimate } from "../konversi-cms/schema.js";
import { initialForm, realDate, safeLink, textValue, validKey, validateForm } from "./form.js";
import { COPY } from "./copy.js";

export const LEGACY = "bootcamp";
export const LIVE = "bootcamp:terbit";
export const DRAFT = "bootcamp:draf";
export const SECTIONS = [LEGACY, LIVE, DRAFT];
export const PAGE_BLOCKS = {
  banner: "Banner pendaftaran",
  syllabus: "Silabus",
  mentors: "Mentor",
  certificate: "Sertifikat",
  pricing: "Biaya",
  closing: "Penutup",
};
export const PROGRAMS = { bootcamp: "bootcamps", course: "courses" };
export const ART = ["enterprise", "data", "tata-kelola", "dev"];
export const PROJECT_PARTS = ["flow", "nav", "table", "kpi", "stamp", "chart"];
export const fill = (template, values = {}) => template?.replace(/\{(\w+)\}/g, (match, key) => Object.hasOwn(values, key) ? String(values[key] ?? "") : match) ?? "";
export const bootcampCopy = (stored) => Object.fromEntries(Object.entries(COPY).map(([area, values]) => [
  area,
  Object.fromEntries(Object.entries(values).map(([key, fallback]) => [key, stored?.[area]?.[key] == null ? fallback : textValue(stored[area][key], 1600)])),
]));

export const DEFAULT_MEDIA = {
  closing: "/lottie/laptop-code-dark.json",
  certificate: "/lottie/certificate.json",
  empty: "/lottie/empty-news.json",
};
const title = "Bootcamp & Course — Sistem Informasi UISI";
const description = "Bootcamp kohort intensif dan kursus mandiri bersertifikat di bidang ERP, data, audit TI, dan pengembangan aplikasi dari S1 Sistem Informasi UISI — lengkap dengan silabus per minggu, mentor, dan biaya.";
const endLinks = [
  { id: "sks", href: "/konversi-sks#kalkulator", kicker: "Jam belajarmu", title: "Hitung jadi SKS — ±{sks} SKS untuk kohort ini" },
  { id: "magang", href: "/magang#lowongan", kicker: "Setelah sertifikat", title: "Pakai keahliannya di tempat magang" },
  { id: "bidang", href: "/bidang-keahlian", kicker: "Biar searah", title: "Cocokkan dengan bidang keahlianmu" },
];

const rows = (value, max = 150) => {
  if (!Array.isArray(value) || value.length > max) throw new Error(`Daftar tidak valid atau melebihi ${max} entri.`);
  return value;
};
const fields = (value, keys, max = 240) => Object.fromEntries(keys.map((key) => [key, textValue(value?.[key], max)]));
const idOf = (value, used) => {
  if (!validKey(value) || value === "all" || used.has(value)) throw new Error("ID tidak valid atau sudah digunakan.");
  used.add(value);
  return value;
};
const number = (value, min, max, fallback = min) => {
  if (value === "" || value == null) return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`Gunakan bilangan bulat antara ${min} dan ${max}.`);
  return n;
};
const url = (value, publish, external = false) => {
  const safe = safeLink(value, external);
  if (publish && value && !safe) throw new Error("Periksa URL. Gunakan tautan HTTP/HTTPS yang valid.");
  return publish ? safe : textValue(value, 2000);
};
const lottie = (value) => /^\/lottie\/[\w-]+\.json$/.test(value || "") ? value : "";

export function initialBootcamp(legacy) {
  const base = mergeBootcamp(legacy);
  let raw = legacy?.data ?? {};
  try { if (typeof raw === "string") raw = JSON.parse(raw) ?? {}; } catch { raw = {}; }
  const seen = {};
  const programs = (kind) => base[PROGRAMS[kind]].map((entry, index) => {
    let slug = entry.slug;
    let suffix = 2;
    while (seen[kind + slug]) slug = `${entry.slug}-${suffix++}`;
    seen[kind + slug] = true;
    const overrides = raw[PROGRAMS[kind]];
    const saved = Array.isArray(overrides) ? overrides.find((item) => item?.slug === entry.slug)?.registration : null;
    const registration = saved ?? entry.registration;
    const href = safeLink(registration?.href || entry.href, true);
    const mode = registration?.mode === "form" ? "form" : href ? "link" : "closed";
    const { href: _href, sks: _sks, ...content } = entry;
    return {
      ...content, id: `${kind}_${index}_${slug.replace(/[^a-z0-9_-]/gi, "-").slice(0, 50)}`, slug, visible: true, archived: false, cover: "", coverAlt: "",
      certified: kind === "course", trial: kind === "course", trialHref: "", illustration: "", sksOverride: null,
      registration: { mode, href, form: initialForm(registration?.fields) },
    };
  });
  return {
    metadata: { title, description, image: "" },
    intro: base.intro,
    notice: { ...base.notice, title: base.notice.sample ? "Pendaftaran kohort {title} dibuka" : base.notice.title, targetSlug: "", visible: true, autoTitle: base.notice.sample },
    sections: Object.fromEntries(Object.keys(PAGE_BLOCKS).map((key) => [key, true])),
    tracks: Object.entries(TRACKS).map(([key, entry]) => ({ key, ...entry, art: key })),
    levels: LEVELS,
    pace: FILTERS.pace.slice(1).map(({ key, label }, i) => ({ key, label, min: [0, 4, 7][i], max: [3, 6, 200][i] })),
    audiences: AUDIENCES,
    bootcamps: programs("bootcamp"),
    courses: programs("course"),
    tiers: base.tiers.map((tier) => ({ ...tier, action: tier.key === "korporat" ? "link" : tier.key, href: tier.key === "korporat" ? "/kontak" : "", label: "" })),
    mentors: { auto: true, items: base.mentors },
    certificate: { issuer: "S1 Sistem Informasi · UISI", prefix: "SI", link: "/konversi-sks#kalkulator", showSks: true },
    weeklyLimit: WEEKLY_LIMIT,
    links: endLinks,
    media: DEFAULT_MEDIA,
    copy: COPY,
  };
}

export function validateBootcamp(input, { publish = false, live } = {}) {
  if (!input || typeof input !== "object") throw new Error("Konten tidak valid.");
  const keys = (list, normalize, max) => {
    const used = new Set();
    return rows(list, max).map((item) => normalize(item, idOf(item?.key, used)));
  };
  const terms = ({ label }, key) => ({ key, label: textValue(label) });
  const tracks = keys(input.tracks, (item, key) => ({
    ...terms(item, key), short: textValue(item.short, 80), lottie: lottie(item.lottie), art: ART.includes(item.art) ? item.art : "dev",
  }), 40);
  const levels = keys(input.levels, terms, 40);
  const audiences = keys(input.audiences, terms, 40);
  const pace = keys(input.pace, (item, key) => {
    const min = number(item.min, 0, 200);
    return { ...terms(item, key), min, max: number(item.max, min, 200, 200) };
  }, 40);
  if (publish && [...tracks, ...levels, ...audiences, ...pace].some((item) => !item.label)) throw new Error("Isi label setiap topik, level, rentang waktu, dan audiens.");
  const trackIds = new Set(tracks.map(({ key }) => key));
  const levelIds = new Set(levels.map(({ key }) => key));
  const programs = (kind) => {
    const key = PROGRAMS[kind];
    const ids = new Set();
    const slugs = new Set();
    const published = live?.[key]?.filter((item) => item.slug) ?? [];
    const list = rows(input[key]).map((item) => {
      const id = idOf(item?.id, ids);
      const slug = textValue(item.slug, 160);
      const was = published.find((entry) => entry.id === id);
      if (was && slug !== was.slug) throw new Error("Slug program yang pernah terbit tidak dapat diubah.");
      if (slug) {
        if (slugs.has(slug)) throw new Error("Slug program sudah digunakan.");
        slugs.add(slug);
      }
      const archived = Boolean(item.archived);
      const visible = !archived && Boolean(item.visible);
      const enabled = publish && visible;
      const track = textValue(kind === "bootcamp" ? item.track : item.topic, 80);
      const { mode = "closed", href, form } = item.registration ?? {};
      if (!["closed", "link", "form"].includes(mode)) throw new Error("Cara pendaftaran tidak dikenal.");
      const registration = { mode, href: url(href, enabled && mode === "link", true), form: validateForm(form ?? initialForm(), enabled && mode === "form") };
      if (enabled && ((!was && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) || !textValue(item.title) || !trackIds.has(track))) throw new Error("Isi judul, slug, dan topik setiap program yang ditampilkan.");
      if (enabled && mode === "link" && !registration.href) throw new Error("Isi tautan eksternal untuk program dengan pendaftaran lewat tautan.");
      const common = {
        id, slug, visible, archived,
        ...fields(item, ["title", "coverAlt"]), lead: textValue(item.lead, 1600),
        cover: url(item.cover, enabled), sample: Boolean(item.sample), registration,
      };
      if (kind === "course") {
        const level = textValue(item.level, 80);
        if (enabled && !levelIds.has(level)) throw new Error("Pilih level setiap course yang ditampilkan.");
        return {
          ...common, topic: track, level, hours: number(item.hours, 1, 200), perWeek: number(item.perWeek, 1, 200),
          certified: Boolean(item.certified), trial: Boolean(item.trial), trialHref: url(item.trialHref, enabled && item.trial),
          lessons: rows(item.lessons).map((lesson) => ({ t: textValue(lesson.t), min: number(lesson.min, 1, 600) })),
        };
      }
      const seats = number(item.seats, 1, 10000);
      const weeks = number(item.weeks, 1, 52);
      if (enabled && !realDate(item.start)) throw new Error("Isi tanggal mulai bootcamp yang valid.");
      return {
        ...common, track, ...fields(item, ["format", "project", "start"]),
        weeks, hours: number(item.hours, 1, 200), seats, seatsLeft: number(item.seatsLeft, 0, seats, 0),
        sksOverride: number(item.sksOverride, 0, 160, null), illustration: lottie(item.illustration),
        needs: rows(item.needs).map((need) => textValue(need, 500)),
        plan: rows(item.plan, 52).map((part) => ({ t: textValue(part.t), can: textValue(part.can, 700) })),
        build: rows(item.build, 52).map((step) => ({ w: number(step.w, 1, 52), part: PROJECT_PARTS.includes(step.part) ? step.part : "stamp", label: textValue(step.label) })),
      };
    });
    if (published.some((entry) => !ids.has(entry.id))) throw new Error("Arsipkan program yang pernah terbit agar riwayatnya tetap tersedia.");
    return list;
  };
  const notice = input.notice ?? {};
  const certificate = input.certificate ?? {};
  const mentorIds = new Set();
  const linkIds = new Set();
  return {
    metadata: { ...fields(input.metadata, ["title", "description"], 500), image: url(input.metadata?.image, publish) },
    intro: fields(input.intro, ["bootcamp", "course"], 1800),
    sections: Object.fromEntries(Object.keys(PAGE_BLOCKS).map((key) => [key, input.sections?.[key] !== false])),
    tracks, levels, audiences, pace,
    bootcamps: programs("bootcamp"),
    courses: programs("course"),
    notice: { ...fields(notice, ["title", "body", "targetSlug"], 1600), visible: notice.visible !== false, autoTitle: Boolean(notice.autoTitle), sample: Boolean(notice.sample) },
    tiers: keys(input.tiers, (item, key) => ({
      key, ...fields(item, ["name", "note", "label"]), action: ["bootcamp", "course", "link", "none"].includes(item.action) ? item.action : "none",
      href: url(item.href, publish && item.action === "link"), popular: Boolean(item.popular), sample: Boolean(item.sample),
      prices: Object.fromEntries(audiences.map((audience) => [audience.key, number(item.prices?.[audience.key], 0, 1e9, null)])),
      items: rows(item.items, 40).map(([label, value]) => [textValue(label), textValue(value)]),
    }), 40),
    mentors: { auto: input.mentors?.auto !== false, items: rows(input.mentors?.items, 100).map((item) => ({
      ...fields(item, ["name", "role", "track", "initials", "slug"]), slug: idOf(item.slug, mentorIds), quote: textValue(item.quote, 1500),
      photo: url(item.photo, publish), href: url(item.href, publish), sample: Boolean(item.sample),
    })) },
    certificate: { ...fields(certificate, ["issuer", "prefix"]), link: url(certificate.link, publish), showSks: certificate.showSks !== false },
    weeklyLimit: number(input.weeklyLimit, 1, 200, WEEKLY_LIMIT),
    links: rows(input.links, 30).map((item) => ({ id: idOf(item.id, linkIds), ...fields(item, ["title", "kicker"]), href: url(item.href, publish) })),
    media: Object.fromEntries(Object.keys(DEFAULT_MEDIA).map((key) => [key, lottie(input.media?.[key])])),
    copy: bootcampCopy(input.copy),
  };
}

export function readProgram(value, kind, slug) {
  if (!Object.hasOwn(PROGRAMS, kind)) return null;
  return value[PROGRAMS[kind]].find((item) => item.slug === slug && item.visible && !item.archived) ?? null;
}

export function resolveBootcamp(value, { dosen, conversionRules } = {}) {
  const bootcamps = value.bootcamps.filter((item) => item.visible && !item.archived).map((item) => ({
    ...item, plan: item.plan.slice(0, item.weeks),
    sks: item.sksOverride ?? creditEstimate({ mode: "jam", weeks: item.weeks, hours: item.hours }, conversionRules),
  }));
  const tracks = new Set(bootcamps.map((item) => item.track));
  const lecturers = value.mentors.auto ? (dosen?.lecturers ?? []).map((item) => ({
    ...item, role: item.role || value.copy.mentors.defaultRole, track: item.fields?.find((field) => tracks.has(field)) ?? item.fields?.[0], href: `/dosen#dosen-${item.slug}`, sample: false,
  })) : [];
  const publicItem = ({ registration, ...item }) => ({ ...item, cover: safeLink(item.cover), registration: { mode: registration.mode, href: registration.mode === "link" ? safeLink(registration.href, true) : "" } });
  return {
    ...value,
    bootcamps: bootcamps.map(publicItem),
    courses: value.courses.filter((item) => item.visible && !item.archived).map(publicItem),
    mentors: [...lecturers, ...value.mentors.items].map((mentor) => ({ ...mentor, photo: safeLink(mentor.photo), href: safeLink(mentor.href) })),
  };
}
