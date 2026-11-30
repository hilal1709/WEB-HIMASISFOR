import { DAYS, mergeLayanan } from "../layanan-content.js";
import { LAYANAN_COPY, layananStatuses } from "./copy.js";

export const LEGACY = "layanan-akademik";
export const LIVE = "layanan:terbit";
export const DRAFT = "layanan:draf";
export const LAYANAN_SECTIONS = [LEGACY, LIVE, DRAFT];
export const BLOCKS = {
  hero: "Pembuka",
  katalog: "Katalog",
  pelacak: "Pelacak",
  lokasi: "Lokasi & jam",
  bantuan: "Bantuan",
};
export const FIELD_TYPES = ["text", "textarea", "select", "date"];
export const MODES = ["optional", "required", "hidden"];
export const MASCOTS = ["wave", "confident", "think", "proud", "laugh", "thumbs-up", "run"];
const HOURS_FORMAT = /^([01]\d|2[0-3]):[0-5]\d$/;
const KEY_FORMAT = /^[a-z][a-z\d_-]{0,70}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function initialLayanan(row) {
  const current = mergeLayanan(row, { includeHidden: true });
  const time = (entry) => String(entry).replace(".", ":").padStart(5, "0");
  return structuredClone({
    ...current,
    blocks: Object.keys(BLOCKS).map((id) => ({ id, visible: true })),
    notice: { ...current.notice, visible: true, action: "apply", href: "", label: "" },
    hours: current.hours.map((slot) => ({
      ...slot,
      open: time(slot.open),
      close: time(slot.close),
      rest: slot.rest?.map(time) ?? null,
    })),
    services: current.services.map((service) => ({ phoneMode: "optional", attachmentMode: "optional", ...service })),
    faq: current.faq.map((item, i) => ({ ...item, key: `tanya-${i + 1}` })),
    links: [
      { href: "/regulasi-akademik#prosedur", kicker: "Cuti, sakit, atau terlambat", title: "Prosedur akademik lengkap" },
      { href: "/jalur-kelulusan", kicker: "Menjelang tugas akhir", title: "Pilih jalur kelulusanmu" },
      { href: "/konversi-sks#kalkulator", kicker: "Kegiatan luar kampus", title: "Hitung SKS yang bisa diakui" },
    ],
    media: {
      mascot: "wave",
      avatar: "/mascot/elvo-wave.webp",
      floor: "bawaan",
      catalogEmpty: "/lottie/empty-news.json",
      trackerEmpty: "/lottie/empty-news.json",
      success: "/lottie/stamp.json",
    },
    copy: LAYANAN_COPY,
  });
}

export function resolveLayanan(value) {
  const categories = value.categories.filter((item) => !item.hidden);
  const services = categories.flatMap(({ key }) => value.services.filter((item) => !item.hidden && item.category === key));
  const available = new Set(services.map(({ key }) => key));
  return {
    ...value,
    categories,
    services,
    rooms: value.rooms.filter((room) => !room.hidden),
    faq: value.faq.filter((item) => !item.hidden).map(({ action, ...item }) => ({
      ...item,
      action: action?.type === "apply" && (!available.size || (action.service && !available.has(action.service))) ? null : action,
    })),
    notice: value.notice.visible ? { ...value.notice, service: available.has(value.notice.service) ? value.notice.service : "" } : null,
    statuses: layananStatuses(value.copy.status),
  };
}

export function safeSiteLink(value, allowHttp = false) {
  if (typeof value !== "string" || /[\x00-\x20\x7f\\]/.test(value)) return "";
  if (value[0] === "/" && value[1] !== "/") return value;
  if (!(allowHttp ? /^https?:\/\//i : /^https:\/\//i).test(value)) return "";
  try {
    const url = new URL(value);
    if ((url.protocol === "https:" || (allowHttp && url.protocol === "http:")) && url.hostname && !url.username && !url.password) return value;
  } catch {}
  return "";
}

export class LayananValidation extends Error {
  constructor(path, message) {
    super(message);
    this.path = path;
  }
}

function assert(condition, path, message) {
  if (!condition) throw new LayananValidation(path, message);
}

function object(input, path) {
  assert(input && typeof input === "object" && !Array.isArray(input), path, "Data belum lengkap.");
  return input;
}

function text(value, path, max = 1600, required = false) {
  assert(typeof value === "string" || value == null, path, "Masukkan teks.");
  const result = (value ?? "").trim();
  assert(result.length <= max, path, `Maksimal ${max} karakter.`);
  assert(!required || result.length, path, "Isi bagian ini.");
  return result;
}

function link(value, path, required = false) {
  const result = text(value, path, 500, required);
  assert(!result || safeSiteLink(result), path, "Gunakan tautan https:// atau rute situs yang diawali /.");
  return result;
}

function lottie(value, path) {
  const result = text(value, path, 160);
  assert(!result || /^\/lottie\/[\w-]+\.json$/.test(result), path, "Pilih ilustrasi Lottie dari aset situs.");
  return result;
}

function oneOf(value, values, path) {
  assert(values.includes(value), path, "Pilih salah satu opsi yang tersedia.");
  return value;
}

function list(value, path, limit) {
  assert(Array.isArray(value) && value.length <= limit, path, `Isi daftar dengan maksimal ${limit} item.`);
  return value;
}

function keyed(value, path, limit, read) {
  const keys = new Set();
  return list(value, path, limit).map((entry) => {
    const { key } = object(entry, path);
    assert(typeof key === "string" && KEY_FORMAT.test(key) && !["constructor", "prototype"].includes(key) && !keys.has(key), path, "ID kosong, tidak valid, atau dipakai lebih dari sekali.");
    keys.add(key);
    return { key, ...read(entry, `${path}.${key}`) };
  });
}

function lines(value, path, max = 30) {
  return list(value, path, max).map((line) => text(line, path, 500)).filter(Boolean);
}

function validateCopy(input, publish) {
  return Object.fromEntries(Object.entries(LAYANAN_COPY).map(([group, fields]) => {
    const current = object(input?.[group], `copy.${group}`);
    return [group, Object.fromEntries(Object.entries(fields).map(([name, example]) => {
      const path = `copy.${group}.${name}`;
      const value = current[name];
      if (Array.isArray(example)) {
        const fixed = name !== "contohPencarian";
        const items = list(value, path, fixed ? example.length : 12).map((line) => text(line, path, 180));
        assert(!fixed || items.length === example.length, path, `Isi ${example.length} bagian.`);
        if (publish) {
          if (name === "judul" || name === "tombolAntrean") assert(items.some(Boolean), path, "Isi judul atau label.");
          if (name === "hari" || name === "langkah") assert(items.every(Boolean), path, "Isi setiap label.");
        }
        return [name, fixed ? items : items.filter(Boolean)];
      }
      const essential = group === "status" && !name.endsWith("Keterangan") || group === "kanal" ||
        group === "halaman" && ["judul", "judulSEO", "ajukan", "tutupDialog"].includes(name) ||
        group === "formulir" && ["judul", "nama", "nim", "email", "kirim", "lanjut", "kode", "kembali", "lacakSekarang"].includes(name) ||
        group === "katalog" && ["labelCari", "bukaHasil", "tutupBanner"].includes(name) ||
        group === "pelacak" && ["judulDialog", "lacak"].includes(name);
      const result = text(value, path, 1300, publish && essential);
      const expected = [...example.matchAll(/\{([a-zA-Z]+)\}/g)].map((match) => match[1]);
      for (const [, token] of result.matchAll(/\{([a-zA-Z]+)\}/g)) {
        assert(expected.includes(token), path, `Variabel {${token}} tidak tersedia.`);
      }
      return [name, result];
    }))];
  }));
}

function readHours(value) {
  const days = new Set();
  const validTime = (hour) => typeof hour === "string" && HOURS_FORMAT.test(hour);
  return list(value, "hours", 7).map((entry) => {
    const { day, open, close, rest } = object(entry, "hours");
    assert(Number.isInteger(day) && day >= 0 && day < 7 && !days.has(day), "hours", "Hari loket tidak valid atau ganda.");
    days.add(day);
    const path = `hours.${day}`;
    assert(validTime(open) && validTime(close) && open < close, path, `Jam buka ${DAYS[day]} harus sebelum jam tutup.`);
    if (rest != null) assert(Array.isArray(rest) && rest.length === 2 && rest.every(validTime) && open < rest[0] && rest[0] < rest[1] && rest[1] < close, path, `Jam rehat ${DAYS[day]} harus berada di antara jam buka dan jam tutup.`);
    return { day, open, close, rest: rest ?? null };
  });
}

export function validateLayanan(input, { publish = false, live } = {}) {
  const value = object(input, "halaman");
  const blockIds = Object.keys(BLOCKS);
  const blocks = list(value.blocks, "blocks", blockIds.length).map((entry) => {
    const { id, visible } = object(entry, "blocks");
    return { id: oneOf(id, blockIds, "blocks"), visible: visible !== false };
  });
  assert(new Set(blocks.map((block) => block.id)).size === blockIds.length, "blocks", "Susunan blok belum lengkap.");

  const categories = keyed(value.categories, "categories", 30, (category, path) => ({
    label: text(category.label, path + ".label", 100, publish),
    note: text(category.note, path + ".note", 260),
    lottie: lottie(category.lottie, path + ".lottie"),
    hidden: category.hidden === true,
  }));
  const categoryKeys = new Set(categories.map(({ key }) => key));
  const services = keyed(value.services, "services", 100, (service, path) => {
    const category = text(service.category, path + ".category", 72);
    assert(!publish || categoryKeys.has(category), path + ".category", "Pilih kategori layanan.");
    const sla = Number(service.sla);
    assert(Number.isInteger(sla) && sla >= (publish ? 1 : 0) && sla <= 365, path + ".sla", "Masukkan estimasi 1–365 hari kerja.");
    const fields = keyed(list(service.fields, path + ".fields", 25).map((field) => ({
      ...object(field, path + ".fields"),
      key: field.name,
    })), path + ".fields", 25, (field, fieldPath) => {
      const type = oneOf(field.type, FIELD_TYPES, fieldPath + ".type");
      const options = type === "select" ? lines(field.options ?? [], fieldPath + ".options") : [];
      assert(!publish || type !== "select" || (options.length && new Set(options).size === options.length), fieldPath + ".options", "Tambahkan pilihan jawaban yang berbeda.");
      return {
        label: text(field.label, fieldPath + ".label", 150, publish),
        type,
        options,
        placeholder: text(field.placeholder, fieldPath + ".placeholder", 280),
        hint: text(field.hint, fieldPath + ".hint", 320),
        required: field.required === true,
      };
    }).map(({ key, ...field }) => ({ name: key, ...field }));
    const related = service.related && object(service.related, path + ".related");
    const href = link(related?.href, path + ".related.href");
    const label = text(related?.label, path + ".related.label", 180, publish && Boolean(href));
    if (publish && label) assert(href, path + ".related.href", "Isi tujuan tautan.");
    return {
      category,
      title: text(service.title, path + ".title", 160, publish),
      lead: text(service.lead, path + ".lead", 750),
      output: text(service.output, path + ".output", 260),
      sla,
      channel: oneOf(service.channel, Object.keys(LAYANAN_COPY.kanal), path + ".channel"),
      needs: lines(service.needs, path + ".needs"),
      steps: lines(service.steps, path + ".steps"),
      fields,
      related: href || label ? { href, label } : null,
      phoneMode: oneOf(service.phoneMode, MODES, path + ".phoneMode"),
      attachmentMode: oneOf(service.attachmentMode, MODES, path + ".attachmentMode"),
      hidden: service.hidden === true,
      sample: service.sample === true,
    };
  });
  const serviceKeys = new Set(services.map(({ key }) => key));
  for (const service of live?.services ?? []) {
    assert(serviceKeys.has(service.key), "services", "Arsipkan layanan yang sudah terbit agar tiket dan tautannya tetap bisa dibaca.");
  }

  const notice = object(value.notice, "notice");
  const serviceRef = (key, path) => {
    const result = text(key, path, 72);
    assert(!publish || !result || serviceKeys.has(result), path, "Pilih layanan yang masih terdaftar.");
    return result;
  };
  const contact = object(value.contact, "contact");
  const email = text(contact.email, "contact.email", 160);
  const whatsapp = text(contact.whatsapp, "contact.whatsapp", 40).replace(/[\s().-]/g, "");
  assert(!email || emailPattern.test(email), "contact.email", "Alamat email belum benar.");
  assert(!whatsapp || /^\+?\d{9,16}$/.test(whatsapp), "contact.whatsapp", "Masukkan nomor WhatsApp yang valid.");
  const media = object(value.media, "media");
  return {
    blocks,
    intro: { body: text(value.intro?.body, "intro.body") },
    notice: {
      visible: notice.visible !== false,
      title: text(notice.title, "notice.title", 180, publish && notice.visible !== false),
      body: text(notice.body, "notice.body"),
      service: serviceRef(notice.service, "notice.service"),
      action: oneOf(notice.action, ["apply", "link", "none"], "notice.action"),
      href: link(notice.href, "notice.href", publish && notice.visible !== false && notice.action === "link"),
      label: text(notice.label, "notice.label", 160, publish && notice.visible !== false && notice.action === "link"),
      sample: notice.sample === true,
    },
    contact: {
      email,
      whatsapp,
      room: text(contact.room, "contact.room", 180),
      building: text(contact.building, "contact.building", 180),
      map: link(contact.map, "contact.map"),
      sample: contact.sample === true,
    },
    hours: readHours(value.hours),
    hoursSample: value.hoursSample === true,
    categories,
    services,
    rooms: keyed(value.rooms, "rooms", 20, (room, path) => ({
      label: text(room.label, path + ".label", 120, publish),
      note: text(room.note, path + ".note", 400),
      href: link(room.href, path + ".href"),
      hidden: room.hidden === true,
    })),
    faq: keyed(value.faq, "faq", 40, (item, path) => {
      const action = item.action && object(item.action, path + ".action");
      const type = action ? oneOf(action.type ?? "link", ["apply", "track", "link"], path + ".action.type") : "";
      return {
        q: text(item.q, path + ".q", 270, publish),
        a: text(item.a, path + ".a", 1600, publish),
        hidden: item.hidden === true,
        action: action ? {
          type,
          label: text(action.label, path + ".action.label", 100, publish),
          ...(type === "apply" && { service: serviceRef(action.service, path + ".action.service") }),
          ...(type === "link" && { href: link(action.href, path + ".action.href", publish) }),
        } : null,
      };
    }),
    links: list(value.links, "links", 15).map((entry, index) => {
      const path = `links.${index}`;
      const item = object(entry, path);
      return {
        kicker: text(item.kicker, path + ".kicker", 110),
        title: text(item.title, path + ".title", 140, publish),
        href: link(item.href, path + ".href", publish),
      };
    }),
    media: {
      mascot: oneOf(media.mascot, ["", ...MASCOTS], "media.mascot"),
      avatar: link(media.avatar, "media.avatar"),
      floor: media.floor === "bawaan" ? "bawaan" : link(media.floor, "media.floor"),
      catalogEmpty: lottie(media.catalogEmpty, "media.catalogEmpty"),
      trackerEmpty: lottie(media.trackerEmpty, "media.trackerEmpty"),
      success: lottie(media.success, "media.success"),
    },
    copy: validateCopy(value.copy, publish),
  };
}
