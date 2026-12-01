import { fold, mergeFaq } from "../faq-content.js";
import { safeLink, validKey } from "../bootcamp-cms/form.js";
import { COPY_GROUPS, initialFaqCopy } from "./copy.js";

export const LEGACY = "faq";
export const DRAFT = "faq:draf";
export const LIVE = "faq:terbit";
export const FAQ_SECTIONS = [LEGACY, DRAFT, LIVE];

export const FAQ_POSES = ["wave", "think", "thumbs-up", "confident", "proud", "run", "laugh"];
export const FAQ_ILLUSTRATIONS = ["qa-student", "qa-campus", "qa-industry", "qa-alumni", "empty-news"];
export const ASK_MIN = 12;
export const ASK_MAX = 400;

const INITIAL_SETTINGS = {
  heroPose: "wave", closingPose: "think", emptyIllustration: "qa-student",
  showCurtain: true, showClosing: true, showAsk: true, showFeedback: true,
  contactHref: "/kontak#surat", defaultDesk: "sekretariat", contactName: "", contactDescription: "",
};

export class FaqValidation extends Error {
  constructor(path, message) {
    super(message);
    this.path = path;
  }
}

export function initialFaq(legacy) {
  const previous = mergeFaq(legacy);
  const copy = initialFaqCopy();
  copy.hero.intro = previous.intro.body;
  const desks = { desk: "", contactHref: "", contactName: "", contactDescription: "" };
  const knownSlugs = new Set(previous.cards.map(({ slug }) => slug));
  const usedSlugs = new Set();
  const cards = previous.cards.map(({ callNo, ...card }) => {
    if (usedSlugs.has(card.slug)) {
      const original = card.slug;
      let suffix = 2;
      do { card.slug = `${original}-${suffix++}`; } while (knownSlugs.has(card.slug) || usedSlugs.has(card.slug));
    }
    usedSlugs.add(card.slug);
    return { ...card, personas: card.personas.filter((key) => key !== "all"), hidden: false,
      source: { label: card.source?.label ?? "", href: card.source?.href ?? "" } };
  });
  return {
    copy,
    settings: { ...INITIAL_SETTINGS },
    breadcrumbs: [
      { key: "beranda", label: "Beranda", href: "/" },
      { key: "layanan", label: "Layanan", href: "" },
      { key: "faq", label: "FAQ", href: "" },
    ],
    hints: ["biaya kuliah", "magang", "skripsi", "beasiswa", "peminatan"].map((label, i) => ({ key: `saran-${i + 1}`, label })),
    banner: { mode: "sample", dismissible: true, action: { label: "", href: "" } },
    drawers: previous.drawers.map((item) => ({ ...desks, ...item, hidden: false })),
    personas: previous.personas.filter(({ key }) => key !== "all").map((item) => ({ ...item, hidden: false })),
    cards,
    references: [
      { key: "kontak", href: "/kontak", kicker: "Kontak", title: "Tulis surat ke meja yang tepat" },
      { key: "layanan", href: "/layanan-akademik", kicker: "Layanan akademik", title: "Ajukan dan lacak surat keterangan" },
      { key: "regulasi", href: "/regulasi-akademik", kicker: "Regulasi akademik", title: "Baca aturan lengkapnya pasal demi pasal" },
    ],
  };
}

const fail = (path, message) => { throw new FaqValidation(path, message); };
const isObject = (value) => value && typeof value === "object" && !Array.isArray(value);
const text = (value, path, max = 300) => {
  const result = typeof value === "string" ? value.trim() : "";
  if (result.length > max) fail(path, `Panjang teks melebihi ${max} karakter.`);
  return result;
};
const hrefText = (value, path) => text(value, path, 2000);

export function faqHref(value) {
  if (typeof value !== "string" || /[\\\s\u0000-\u001f\u007f]/.test(value)) return "";
  if (/^#.+$/.test(value)) return value;
  if (/^\/(?!\/)/.test(value) || /^https?:\/\//i.test(value)) return safeLink(value);
  return "";
}

function normalizeItems(items, path, limit, read, id = "key") {
  if (!Array.isArray(items) || items.length > limit) fail(path, `Gunakan maksimal ${limit} item.`);
  const seen = new Set();
  return items.map((item, i) => {
    const at = `${path}.${i}`;
    const key = item?.[id];
    const valid = id === "slug" ? typeof key === "string" && key.trim() === key && key.length > 0 && key.length <= 300 && !/[\u0000-\u001f\u007f]/.test(key) : validKey(key);
    if (!valid || seen.has(key)) fail(at, "Identitas item kosong atau sudah dipakai.");
    seen.add(key);
    return { [id]: key, ...read(item, at) };
  });
}

const named = (item, at) => ({ label: text(item.label, `${at}.label`) });
const titledLink = (item, at) => ({ ...named(item, at), href: hrefText(item.href, `${at}.href`) });
const choice = (value, options, path) => options.includes(value) ? value : fail(path, "Pilihan tidak valid.");
const deskKey = (value, path) => !value || validKey(value) ? value || "" : fail(path, "Pilih meja Kontak yang valid.");
const optionalHref = (href, path) => {
  if (href && !faqHref(href)) fail(path, "Gunakan tautan halaman, jangkar, atau URL HTTP(S) yang valid.");
};

function validatePublication(value) {
  const { copy, settings, breadcrumbs, hints, banner, drawers, personas, cards, references } = value;
  const missing = (field, path, message) => { if (!field) fail(path, message); };
  missing(copy.seo.title, "copy.seo.title", "Isi judul metadata.");
  missing(copy.hero.title, "copy.hero.title", "Isi judul FAQ.");
  missing(copy.hero.searchLabel, "copy.hero.searchLabel", "Isi label aksesibel pencarian.");
  missing(copy.hero.searchSubmit, "copy.hero.searchSubmit", "Isi label tombol cari.");
  missing(copy.hero.allAudiences, "copy.hero.allAudiences", "Isi label untuk semua pembaca.");
  missing(copy.catalog.allTopics, "copy.catalog.allTopics", "Isi label untuk semua topik.");
  missing(copy.catalog.emptyTitle, "copy.catalog.emptyTitle", "Isi pesan untuk katalog kosong.");

  if (settings.showAsk) {
    for (const field of ["action", "title", "label", "submit", "forward", "minError", "successTitle", "errorTitle"]) {
      missing(copy.ask[field], `copy.ask.${field}`, "Isi teks untuk aksi dan status modal pertanyaan.");
    }
    if (!copy.ask.template.includes("{question}")) fail("copy.ask.template", "Sertakan {question} agar isi pertanyaan ikut tersalin.");
    missing(settings.contactHref, "settings.contactHref", "Isi tujuan umum setelah pertanyaan disalin.");
  }
  if (settings.showFeedback) {
    for (const field of ["yes", "no", "yesReply", "noReply", "toastTitle"]) {
      missing(copy.feedback[field], `copy.feedback.${field}`, "Isi label aksi dan status umpan balik.");
    }
  }
  optionalHref(settings.contactHref, "settings.contactHref");

  if (banner.mode !== "off" && !copy.banner.title && !copy.banner.body) fail("copy.banner.title", "Isi judul atau isi banner yang ditampilkan.");
  if (banner.action.href || banner.action.label) {
    missing(banner.action.label && banner.action.href, "banner.action.href", "Isi label dan tujuan tombol banner.");
    optionalHref(banner.action.href, "banner.action.href");
  }

  breadcrumbs.forEach((item, i) => {
    missing(item.label, `breadcrumbs.${i}.label`, "Isi nama breadcrumb.");
    optionalHref(item.href, `breadcrumbs.${i}.href`);
  });
  hints.forEach((item, i) => missing(item.label, `hints.${i}.label`, "Isi saran pencarian atau hapus barisnya."));
  references.forEach((item, i) => {
    missing(item.title && item.href, `references.${i}.href`, "Isi judul dan tujuan tautan rujukan.");
    optionalHref(item.href, `references.${i}.href`);
  });
  const visibleDrawers = new Set();
  drawers.forEach((item, i) => {
    optionalHref(item.contactHref, `drawers.${i}.contactHref`);
    if (item.hidden) return;
    missing(item.label, `drawers.${i}.label`, "Isi nama topik yang ditampilkan.");
    visibleDrawers.add(item.key);
  });
  personas.forEach((item, i) => {
    if (!item.hidden) missing(item.label, `personas.${i}.label`, "Isi nama kelompok pembaca yang ditampilkan.");
  });
  const questions = new Set();
  cards.forEach((card, i) => {
    const at = `cards.${i}`;
    if (card.source.href || card.source.label) {
      missing(card.source.label && card.source.href, `${at}.source.href`, "Isi label dan tujuan tautan sumber.");
      optionalHref(card.source.href, `${at}.source.href`);
    }
    if (card.hidden || !visibleDrawers.has(card.drawer)) return;
    missing(card.q, `${at}.q`, "Isi pertanyaan yang ditampilkan.");
    missing(card.a, `${at}.a`, "Isi jawaban yang ditampilkan.");
    const normalized = fold(card.q).replace(/\s+/g, " ").replace(/[?!.]+$/, "").trim();
    if (questions.has(normalized)) fail(`${at}.q`, "Pertanyaan yang sama sudah tampil di FAQ.");
    questions.add(normalized);
  });
}

export function validateFaq(input, { publish = false } = {}) {
  if (!isObject(input) || !isObject(input.copy) || !isObject(input.settings) || !isObject(input.banner)) fail("", "Konfigurasi FAQ tidak valid.");
  const copy = Object.fromEntries(Object.entries(COPY_GROUPS).map(([group, { fields }]) => [group, Object.fromEntries(fields.map(
    ([key, , initial, long]) => [key, text(input.copy[group]?.[key] ?? initial, `copy.${group}.${key}`, long ? 2000 : 300)],
  ))]));
  const settings = { ...INITIAL_SETTINGS };
  for (const key of ["showCurtain", "showClosing", "showAsk", "showFeedback"]) settings[key] = input.settings[key] !== false;
  settings.heroPose = choice(input.settings.heroPose, ["", ...FAQ_POSES], "settings.heroPose");
  settings.closingPose = choice(input.settings.closingPose, ["", ...FAQ_POSES], "settings.closingPose");
  settings.emptyIllustration = choice(input.settings.emptyIllustration, ["", ...FAQ_ILLUSTRATIONS], "settings.emptyIllustration");
  settings.defaultDesk = deskKey(input.settings.defaultDesk, "settings.defaultDesk");
  settings.contactHref = hrefText(input.settings.contactHref, "settings.contactHref");
  settings.contactName = text(input.settings.contactName, "settings.contactName");
  settings.contactDescription = text(input.settings.contactDescription, "settings.contactDescription");
  const banner = {
    mode: choice(input.banner.mode, ["sample", "always", "off"], "banner.mode"),
    dismissible: input.banner.dismissible !== false,
    action: titledLink(input.banner.action ?? {}, "banner.action"),
  };
  const personas = normalizeItems(input.personas, "personas", 50, (item, at) => {
    if (item.key === "all") fail(at, "Identitas ini dipakai untuk pilihan semua pembaca.");
    return { ...named(item, at), hidden: item.hidden === true };
  });
  const drawers = normalizeItems(input.drawers, "drawers", 60, (item, at) => ({
    ...named(item, at),
    code: text(item.code, `${at}.code`, 20),
    desk: deskKey(item.desk, `${at}.desk`),
    hidden: item.hidden === true,
    contactHref: hrefText(item.contactHref, `${at}.contactHref`),
    contactName: text(item.contactName, `${at}.contactName`),
    contactDescription: text(item.contactDescription, `${at}.contactDescription`),
  }));
  const drawerKeys = new Set(drawers.map(({ key }) => key));
  const personaKeys = new Set(personas.map(({ key }) => key));
  const cards = normalizeItems(input.cards, "cards", 1000, (item, at) => {
    if (!drawerKeys.has(item.drawer)) fail(`${at}.drawer`, "Pilih topik yang tersedia.");
    if (!Array.isArray(item.personas) || item.personas.some((key) => !personaKeys.has(key))) fail(`${at}.personas`, "Pilih kelompok pembaca yang tersedia.");
    return {
      drawer: item.drawer, personas: [...new Set(item.personas)], hidden: item.hidden === true, sample: item.sample === true,
      q: text(item.q, `${at}.q`, 500), a: text(item.a, `${at}.a`, 5000), source: titledLink(item.source ?? {}, `${at}.source`),
    };
  }, "slug");
  const value = {
    copy, settings, banner, drawers, personas, cards,
    breadcrumbs: normalizeItems(input.breadcrumbs, "breadcrumbs", 8, titledLink),
    hints: normalizeItems(input.hints, "hints", 20, named),
    references: normalizeItems(input.references, "references", 24, (item, at) => ({
      title: text(item.title, `${at}.title`), kicker: text(item.kicker, `${at}.kicker`), href: hrefText(item.href, `${at}.href`),
    })),
  };
  if (publish) validatePublication(value);
  return value;
}

export function resolveFaq(value) {
  const drawers = value.drawers.filter(({ hidden, label }) => !hidden && label).map((item) => ({ ...item, contactHref: faqHref(item.contactHref) }));
  const personas = value.personas.filter(({ hidden, label }) => !hidden && label);
  const breadcrumbs = value.breadcrumbs.filter(({ label }) => label).map((item) => ({ ...item, href: faqHref(item.href) }));
  const references = value.references.filter(({ href, title }) => title && faqHref(href));
  const hints = value.hints.filter(({ label }) => label);
  const groupedCards = new Map(drawers.map(({ key }) => [key, []]));
  for (const card of value.cards) {
    if (!card.hidden && card.q && card.a) groupedCards.get(card.drawer)?.push(card);
  }
  const { cardPrefix } = value.copy.catalog;
  const cards = drawers.flatMap((drawer) => groupedCards.get(drawer.key).map((card, i) => {
    const href = faqHref(card.source.href);
    return {
      ...card,
      source: href && card.source.label ? { ...card.source, href, external: /^https?:/i.test(href) } : null,
      callNo: [cardPrefix, drawer.code, String(i + 1).padStart(2, "0")].filter(Boolean).join("·"),
    };
  }));
  return {
    ...value,
    copy: { ...value.copy, ask: { generalDesk: initialFaqCopy().ask.generalDesk, ...value.copy.ask } },
    settings: { ...value.settings, contactHref: faqHref(value.settings.contactHref) },
    banner: { ...value.banner, action: value.banner.action.label && faqHref(value.banner.action.href) ? value.banner.action : null },
    breadcrumbs, references, hints, drawers, cards,
    personas: [{ key: "all", label: value.copy.hero.allAudiences }, ...personas],
  };
}
