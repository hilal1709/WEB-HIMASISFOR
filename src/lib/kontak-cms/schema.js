import { POSES } from "../home-cms/schema.js";
import { FOOTER } from "../home-content.js";
import { ADDRESS, DESKS, LIMITS, MAP_QUERY, ROLES, TOPICS, waNumber } from "../kontak-content.js";
import { CONTACT } from "../layanan-content.js";
import { safeLink, validKey } from "../bootcamp-cms/form.js";
import { COPY_GROUPS, INITIAL_COPY } from "./copy.js";

export const LEGACY = "kontak";
export const DRAFT = "kontak:draf";
export const LIVE = "kontak:terbit";
export const KONTAK_SECTIONS = [LEGACY, DRAFT, LIVE];

export const BLOCKS = {
  hero: "Pembuka",
  "papan-sambung": "Papan sambung",
  surat: "Formulir surat",
  lokasi: "Lokasi",
  "media-sosial": "Media sosial",
};

export const ASSETS = {
  elvo: POSES,
  stamp: ["/lottie/stamp.json", "/lottie/stamp-dark.json"],
  receipt: ["/lottie/envelope-sent.json", "/lottie/envelope-sent-dark.json"],
  location: ["location", "globe", "home"],
  social: ["Instagram", "TikTok", "YouTube"],
};

const CHANNEL_MODES = ["layanan", "manual", "off"];
const EMAIL = /^[^\s@<>,?:&#%/\\]+@[^\s@<>,?:&#%/\\]+\.[a-z0-9-]{2,}$/i;
const PHONE = /^[1-9]\d{7,14}$/;
const settingDefaults = {
  showCurtain: true,
  showStamp: true,
  showPostmark: true,
  showAddress: true,
  showRole: true,
  showReplyEmail: true,
  showMap: true,
};

export class KontakValidation extends Error {
  constructor(path, message) {
    super(message);
    this.path = path;
  }
}

const fail = (path, message) => { throw new KontakValidation(path, message); };
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const clean = (value) => typeof value === "string" ? value.trim() : "";

function legacyData(row) {
  try {
    const data = typeof row?.data === "string" ? JSON.parse(row.data) : row?.data;
    return isObject(data) ? data : {};
  } catch {
    return {};
  }
}

function channelFromLegacy(value) {
  const text = clean(value);
  return { mode: text ? "manual" : "layanan", value: text };
}

export function initialKontak(row) {
  const legacy = legacyData(row);
  const copy = structuredClone(INITIAL_COPY);
  copy.hero.intro = clean(legacy.intro) || clean(row?.content) || copy.hero.intro;
  const deskOverrides = Array.isArray(legacy.desks) ? legacy.desks : [];

  return {
    copy,
    layout: Object.keys(BLOCKS).map((key) => ({ key, hidden: false })),
    settings: { ...settingDefaults, homeHref: "/" },
    assets: { elvo: "wave", stamp: ASSETS.stamp[0], receipt: ASSETS.receipt[0], location: "location" },
    channels: { email: channelFromLegacy(legacy.email), whatsapp: channelFromLegacy(waNumber(legacy.whatsapp)) },
    office: {
      mode: "layanan", room: CONTACT.room, building: CONTACT.building, sample: CONTACT.sample,
      addressLines: ADDRESS.split(/, (?=Jl\. )/), mapQuery: MAP_QUERY,
    },
    limits: { ...LIMITS },
    banner: { mode: "missing", dismissible: true },
    desks: DESKS.map((desk) => {
      const item = deskOverrides.find((entry) => entry?.key === desk.key);
      const handles = clean(item?.handles);
      return { ...desk, name: clean(item?.name) || desk.name, handles: handles || desk.handles, sample: !handles && desk.sample, hidden: false };
    }),
    topics: TOPICS.map((topic) => ({
      ...topic, hidden: false, link: { label: topic.link?.label ?? "", href: topic.link?.href ?? "" },
    })),
    roles: ROLES.map((label, index) => ({ key: `peran-${index + 1}`, label, hidden: false })),
    socials: FOOTER.socials.map(({ name, href }) => ({
      key: name.toLowerCase(), label: name, platform: name, href,
      handle: `@${new URL(href).pathname.split("/").pop().replace(/^@/, "")}`,
      image: "", hidden: false,
    })),
  };
}

function text(value, path, max = 240) {
  if (typeof value !== "string") fail(path, "Isi dengan teks.");
  if (value.length > max) fail(path, `Gunakan maksimal ${max} karakter.`);
  return value.trim();
}

function choice(value, options, path) {
  if (!options.includes(value)) fail(path, "Pilih salah satu nilai yang tersedia.");
  return value;
}

function href(value, path, { external = false, required = false } = {}) {
  const content = text(value, path, 2000);
  if ((content || required) && !safeLink(content, external)) fail(path, "Masukkan tautan yang valid.");
  return content;
}

function integer(value, min, max, path) {
  if (!Number.isInteger(value) || value < min || value > max) fail(path, `Masukkan angka antara ${min} dan ${max}.`);
  return value;
}

function items(value, path, normalize) {
  if (!Array.isArray(value) || value.length > 50) fail(path, "Gunakan paling banyak 50 entri.");
  const keys = new Set();
  return value.map((item, index) => {
    const at = `${path}.${index}`;
    if (!isObject(item) || !validKey(item.key) || keys.has(item.key)) fail(at, "Identitas entri tidak valid atau sudah digunakan.");
    keys.add(item.key);
    return { key: item.key, hidden: item.hidden === true, ...normalize(item, at) };
  });
}

function normalizeChannel(input, name, publish) {
  const at = `channels.${name}`;
  const mode = choice(input?.mode, CHANNEL_MODES, `${at}.mode`);
  const entry = text(input.value, `${at}.value`, 180);
  const value = name === "whatsapp" && /^[+\d\s().-]*$/.test(entry) ? waNumber(entry) : entry;
  const valid = name === "email" ? EMAIL.test(value) : PHONE.test(value);
  if (publish && mode === "manual" && !valid) fail(`${at}.value`, "Masukkan kanal kontak yang valid.");
  return { mode, value };
}

function validatePublication(value) {
  const { copy, layout, settings, office, desks, topics, roles, socials } = value;
  const active = (key) => layout.some((block) => block.key === key && !block.hidden);
  const require = (condition, path, message) => { if (!condition) fail(path, message); };
  require(layout.some(({ hidden }) => !hidden), "layout", "Tampilkan setidaknya satu bagian.");
  require(copy.seo.title, "copy.seo.title", "Isi judul halaman.");
  for (const [key, group] of [["hero", "hero"], ["papan-sambung", "switchboard"], ["surat", "form"], ["lokasi", "office"], ["media-sosial", "social"]]) {
    require(!active(key) || copy[group].title || copy[group].accent, `copy.${group}.title`, "Isi judul bagian yang ditampilkan.");
  }

  const visibleDesks = new Set();
  desks.forEach((item, index) => {
    if (item.hidden) return;
    require(item.name, `desks.${index}.name`, "Isi nama meja tujuan.");
    visibleDesks.add(item.key);
  });
  topics.forEach((item, index) => {
    if (item.hidden) return;
    require(item.label, `topics.${index}.label`, "Isi nama topik.");
    require(visibleDesks.has(item.desk), `topics.${index}.desk`, "Pilih meja tujuan yang tampil untuk topik ini.");
    require(Boolean(item.link.href) === Boolean(item.link.label), `topics.${index}.link`, "Isi label dan tautan rujukan, atau kosongkan keduanya.");
  });

  if (active("surat")) {
    require(topics.some(({ hidden }) => !hidden), "topics", "Tampilkan satu topik agar pengunjung bisa menulis surat.");
    require(copy.letter.body.includes("{message}"), "copy.letter.body", "Sisipkan {message} untuk menyertakan isi surat pengunjung.");
    const labels = ["topicLabel", "messageLabel", "nameLabel", "copyButton"];
    if (settings.showRole) labels.push("roleLabel", "roleChoiceLabel");
    if (settings.showReplyEmail) labels.push("emailLabel");
    for (const key of labels) require(copy.form[key], `copy.form.${key}`, "Isi label yang digunakan pengunjung.");
  }
  if (active("lokasi") && settings.showMap) {
    require(office.mapQuery, "office.mapQuery", "Isi tujuan peta atau sembunyikan peta.");
    require(copy.office.mapLabel, "copy.office.mapLabel", "Isi judul peta untuk pembaca layar.");
  }

  roles.forEach((item, index) => {
    if (!item.hidden) require(item.label, `roles.${index}.label`, "Isi nama peran.");
  });
  socials.forEach((item, index) => {
    if (item.hidden) return;
    require(item.label, `socials.${index}.label`, "Isi nama akun sosial.");
    require(item.href, `socials.${index}.href`, "Isi tautan akun sosial.");
  });
}

export function validateKontak(input, { publish = false } = {}) {
  if (!isObject(input?.copy)) fail("copy", "Konfigurasi Kontak tidak valid.");
  const defaults = initialKontak();
  const copy = Object.fromEntries(Object.entries(COPY_GROUPS).map(([group, fields]) => [
    group, Object.fromEntries(fields.map(([key, , initial, long]) => [
      key, text(input.copy[group]?.[key] ?? initial, `copy.${group}.${key}`, long ? 2500 : 300),
    ])),
  ]));
  const layout = items(input.layout, "layout", (item, at) => {
    if (!Object.hasOwn(BLOCKS, item.key)) fail(at, "Bagian halaman tidak dikenal.");
  });
  if (layout.length !== defaults.layout.length) fail("layout", "Susunan halaman belum lengkap.");

  const office = input.office;
  if (!isObject(office) || !Array.isArray(office.addressLines) || office.addressLines.length > 8) fail("office.addressLines", "Isi alamat dalam maksimal delapan baris.");
  const limits = input.limits;
  const message = integer(limits?.message, 1, 4000, "limits.message");
  const value = {
    copy,
    layout,
    settings: {
      ...Object.fromEntries(Object.entries(settingDefaults).map(([key, initial]) => [key, (input.settings?.[key] ?? initial) === true])),
      homeHref: href(input.settings?.homeHref ?? "/", "settings.homeHref"),
    },
    assets: Object.fromEntries(Object.entries(defaults.assets).map(([key, initial]) => [
      key, choice(input.assets?.[key] ?? initial, ["", ...ASSETS[key]], `assets.${key}`),
    ])),
    channels: {
      email: normalizeChannel(input.channels?.email, "email", publish),
      whatsapp: normalizeChannel(input.channels?.whatsapp, "whatsapp", publish),
    },
    office: {
      mode: choice(office.mode, ["layanan", "manual"], "office.mode"),
      room: text(office.room, "office.room"), building: text(office.building, "office.building"),
      sample: office.sample === true,
      addressLines: office.addressLines.map((line, i) => text(line, `office.addressLines.${i}`, 400)).filter(Boolean),
      mapQuery: text(office.mapQuery, "office.mapQuery", 500),
    },
    limits: { name: integer(limits.name, 1, 160, "limits.name"), message, minMessage: integer(limits.minMessage, 1, message, "limits.minMessage") },
    banner: {
      mode: choice(input.banner?.mode, ["missing", "always", "off"], "banner.mode"),
      dismissible: input.banner.dismissible !== false,
    },
    desks: items(input.desks, "desks", (d, at) => ({ name: text(d.name, `${at}.name`), handles: text(d.handles, `${at}.handles`, 500), sample: d.sample === true })),
    topics: items(input.topics, "topics", (t, at) => {
      if (t.desk && !validKey(t.desk)) fail(`${at}.desk`, "Identitas meja tidak valid.");
      return { label: text(t.label, `${at}.label`), desk: t.desk || "", link: { label: text(t.link?.label ?? "", `${at}.link.label`), href: href(t.link?.href ?? "", `${at}.link.href`) } };
    }),
    roles: items(input.roles, "roles", (r, at) => ({ label: text(r.label, `${at}.label`) })),
    socials: items(input.socials, "socials", (s, at) => ({
      label: text(s.label, `${at}.label`), platform: choice(s.platform, ["", ...ASSETS.social], `${at}.platform`),
      handle: text(s.handle, `${at}.handle`), href: href(s.href, `${at}.href`, { external: true }),
      image: href(s.image, `${at}.image`),
    })),
  };
  if (publish) validatePublication(value);
  return value;
}

export function resolveKontak(value, linked = CONTACT) {
  const { copy, layout, office } = value;
  const visible = (items) => items.filter(({ hidden }) => !hidden);
  const desks = visible(value.desks).filter(({ name }) => name.trim());
  const deskKeys = new Set(desks.map(({ key }) => key));
  const topics = visible(value.topics).filter(({ label, desk }) => label.trim() && deskKeys.has(desk)).map((item) => {
    const url = safeLink(item.link.href);
    return { ...item, link: url && item.link.label ? { ...item.link, href: url, external: /^https?:/i.test(url) } : null };
  });
  const channel = (name) => {
    const { mode, value: manual } = value.channels[name];
    const input = mode === "manual" ? manual : mode === "layanan" ? linked[name] : "";
    const text = clean(input);
    if (name === "email") return EMAIL.test(text) ? text : "";
    const phone = /^[+\d\s().-]*$/.test(text) ? waNumber(text) : "";
    return PHONE.test(phone) ? phone : "";
  };
  const addressLines = office.addressLines.map(clean).filter(Boolean);
  const query = clean(office.mapQuery);
  const show = Object.fromEntries(layout.map(({ key, hidden }) => [key, !hidden]));

  return {
    ...value,
    show,
    settings: { ...value.settings, homeHref: safeLink(value.settings.homeHref) },
    channels: { email: channel("email"), whatsapp: channel("whatsapp") },
    office: {
      ...(office.mode === "layanan" ? { room: clean(linked.room), building: clean(linked.building), sample: linked.sample } : office),
      addressLines, address: addressLines.join(", "),
      embed: query && value.settings.showMap ? `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed` : "",
      directions: query ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}` : "",
    },
    copy,
    desks,
    topics,
    roles: value.settings.showRole ? visible(value.roles).filter(({ label }) => label.trim()) : [],
    socials: visible(value.socials).filter(({ href, label }) => label.trim() && safeLink(href, true)).map((item) => ({ ...item, image: safeLink(item.image) })),
  };
}
