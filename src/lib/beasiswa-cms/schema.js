import { ACHIEVEMENT, DEFAULT_PASSPORT, INCOME, KELAS, KINDS, initials, mergeBeasiswa } from "../beasiswa-content.js";
import { ANSWER_MESSAGES, FORM_TEXT, initialForm, safeLink, textValue, validateForm, validKey } from "../bootcamp-cms/form.js";
import { BEASISWA_ART, BEASISWA_POSES, COPY, FORM_FEEDBACK, SECTIONS, phrase } from "./copy.js";
import { validWindow } from "./schedule.js";

export const LEGACY = "beasiswa";
export const DRAFT = "beasiswa:draf";
export const LIVE = "beasiswa:terbit";
export const BEASISWA_SECTIONS = [LEGACY, DRAFT, LIVE];
export const SLUG = /^[a-z0-9][a-z0-9_-]{0,159}$/i;

export const CHOICES = { kind: Object.entries(KINDS).map(([key, label]) => ({ key, label })), income: INCOME, achievement: ACHIEVEMENT, kelas: KELAS };
const OBLIGATION_LINKS = [
  { href: "/layanan-akademik#layanan-surat-aktif", label: "Minta surat aktif kuliah", note: "Diminta hampir semua beasiswa" },
  { href: "/layanan-akademik#layanan-rekomendasi", label: "Ajukan surat rekomendasi prodi", note: "Untuk beasiswa mitra & lembaga" },
  { href: "/regulasi-akademik#simulasi", label: "Hitung IPS yang perlu kamu jaga", note: "Simulator di Regulasi Akademik" },
];
const WALLET_LINKS = [{ href: "/program-kelas", label: "Biaya tiap kelas" }, { href: "/kontak", label: "Tanya sekretariat prodi" }];

const sectionKeys = Object.keys(SECTIONS);
const list = (value) => Array.isArray(value) ? value : [];
const text = (value, limit = 1600) => textValue(value, limit);
const bounded = (value, min, max, fallback) => value === "" || value == null || !Number.isFinite(Number(value))
  ? fallback : Math.max(min, Math.min(max, Number(value)));
const label = (value) => text(value, 240);
const slugOf = (value) => text(value, 160);

export const blankForm = () => ({ ...FORM_TEXT, ...FORM_FEEDBACK, validation: { ...ANSWER_MESSAGES }, returnLabel: "Kembali ke detail", sections: [{ id: "first", title: "", description: "", questions: [] }] });
export const contactTemplate = () => [
  { id: "name", type: "text", label: "Nama lengkap", contact: "name", required: false },
  { id: "email", type: "email", label: "Email", contact: "email", required: false },
];

export function newScholarship(id) {
  return {
    id, slug: "", name: "", org: "", kind: "", mono: "", lead: "", coverage: 0, living: false, sample: false, hidden: false,
    windows: [], rules: { ipk: 0, semester: [1, 8], income: "", achievement: "", kelas: [] }, covers: [], keep: [], docs: [],
    registration: { mode: "link", availability: "closed", href: "", form: blankForm() },
  };
}

function legacyForm(fields) {
  if (Array.isArray(fields) && fields.length) {
    const form = initialForm(fields);
    for (const field of form.sections[0].questions) {
      if (field.id === "applicantType" && ["select", "radio"].includes(field.type)) field.contact = "audience";
    }
    return { ...blankForm(), ...form, returnLabel: "Kembali ke detail" };
  }
  const choices = [{ id: "aktif", label: "Mahasiswa aktif" }, { id: "calon", label: "Calon mahasiswa" }];
  const question = (id, label, props) => ({ id, label, type: "text", ...props });
  const when = (option) => ({ field: "applicantType", option });
  return {
    ...blankForm(),
    sections: [{ id: "first", title: "", description: "", questions: [
      question("applicantType", "Status pendaftar", { type: "select", options: choices, required: true, contact: "audience" }),
      ...contactTemplate().map((field) => ({ ...field, required: true })),
      question("phone", "WhatsApp / nomor HP", { type: "tel", contact: "phone", required: true }),
      question("nim", "NIM", { contact: "nim", required: true, condition: when("aktif") }),
      question("semester", "Semester", { type: "number", condition: when("aktif") }),
      question("ipk", "IPK", { type: "number", condition: when("aktif") }),
      question("school", "Asal sekolah", { condition: when("calon") }),
      question("graduationYear", "Tahun lulus / kelas terakhir", { condition: when("calon") }),
      question("reportScore", "Nilai rata-rata rapor", { type: "number", condition: when("calon") }),
      question("admissionStatus", "Status diterima di UISI", { condition: when("calon") }),
      question("income", "Penghasilan orang tua"),
      question("notes", "Alasan mendaftar / catatan", { type: "textarea" }),
      question("documents", "Berkas persyaratan", { type: "file", multiple: true }),
    ] }],
  };
}

export function initialBeasiswa(legacy) {
  const { intro, items, notice } = mergeBeasiswa(legacy, { includeHidden: true });
  let raw = legacy?.data;
  if (typeof raw === "string") { try { raw = JSON.parse(raw); } catch { raw = null; } }
  const oldRegistrations = new Map(list(raw?.items).map((item) => [item?.slug, item?.registration]));
  return {
    copy: { ...COPY, hero: { ...COPY.hero, body: intro.body } },
    blocks: sectionKeys.map((key) => ({ key, visible: true })),
    choices: CHOICES,
    assets: { heroPose: "confident", walletArt: "wallet" },
    notice: { mode: notice ? "manual" : "auto", title: notice?.title ?? "", body: notice?.body ?? "" },
    eligibility: { warningIpk: 2.75, showWarning: true },
    obligationsLinks: OBLIGATION_LINKS,
    walletLinks: WALLET_LINKS,
    items: items.map(({ registration, rules, href, monogram, ...item }, index) => {
      const old = oldRegistrations.get(item.slug);
      const mode = registration.mode === "form" ? "form" : "link";
      const url = safeLink(registration.href);
      return {
        ...item, id: `awal_${index}`, mono: item.mono || monogram,
        rules: {
          ...rules,
          income: rules.income < INCOME.length - 1 ? INCOME[rules.income]?.key ?? "" : "",
          achievement: rules.achievement > 0 ? ACHIEVEMENT[rules.achievement]?.key ?? "" : "",
          kelas: rules.kelas.length === KELAS.length ? [] : rules.kelas,
        },
        windows: item.windows.map((window) => ({ ...window, label: label(window.label) })).filter(validWindow),
        registration: {
          mode, href: url,
          availability: old?.mode === "" ? "closed" : mode === "form" || url ? "manual" : "closed",
          form: mode === "form" || old?.fields?.length ? legacyForm(old?.fields) : blankForm(),
        },
      };
    }),
  };
}

export function validateBeasiswa(input, { publish = false, live } = {}) {
  if (!input || !Array.isArray(input.items) || input.items.length > 100) throw new Error("Gunakan maksimal 100 program beasiswa.");
  const copy = Object.fromEntries(Object.entries(COPY).map(([group, defaults]) => [group, Object.fromEntries(
    Object.entries(defaults).map(([key, value]) => [key, text(input.copy?.[group]?.[key] ?? value)]),
  )]));
  const order = list(input.blocks);
  const keys = order.map((block) => block?.key);
  if (keys.length !== sectionKeys.length || new Set(keys).size !== sectionKeys.length || !keys.every((key) => Object.hasOwn(SECTIONS, key))) {
    throw new Error("Susunan bagian halaman tidak valid.");
  }
  const blocks = order.map(({ key, visible }) => ({ key, visible: Boolean(visible) }));
  if (publish && (!copy.halaman.title || (blocks.find((block) => block.key === "hero").visible && !copy.hero.title))) throw new Error("Isi judul halaman dan pembuka.");

  const choices = Object.fromEntries(Object.entries(CHOICES).map(([name, defaults]) => {
    const values = list(input.choices?.[name] ?? defaults).map((option) => ({ key: option?.key, label: label(option?.label) }));
    if (values.length > 24 || new Set(values.map((option) => option.key)).size !== values.length || values.some((option) => !validKey(option.key))) {
      throw new Error("Pilihan kategori atau kelayakan tidak valid.");
    }
    if (publish && (!values.length || values.some((option) => !option.label))) throw new Error("Isi label dan sisakan satu pilihan di setiap kelompok kelayakan.");
    return [name, values];
  }));
  const choiceValid = (group, key) => choices[group].some((choice) => choice.key === key);
  const published = list(live?.items).filter((item) => item.slug);
  const byId = new Map(published.map((item) => [item.id, item.slug]));
  const bySlug = new Map(published.map((item) => [item.slug, item.id]));
  const ids = new Set();
  const slugs = new Set();

  const items = input.items.map((raw) => {
    const id = raw?.id;
    if (!validKey(id) || ids.has(id)) throw new Error("ID program beasiswa tidak valid atau duplikat.");
    ids.add(id);
    const name = label(raw.name);
    const slug = slugOf(raw.slug);
    const visible = publish && !raw.hidden;
    const fail = (message) => { throw new Error(`${name || "Program baru"} — ${message}`); };
    if (visible && (!name || !SLUG.test(slug))) fail("Isi nama dan slug program yang valid.");
    if (publish && slug && (slugs.has(slug) || (bySlug.has(slug) && bySlug.get(slug) !== id))) fail("Slug sudah dipakai program lain.");
    if (publish && byId.has(id) && byId.get(id) !== slug) fail("Slug program yang sudah tampil harus dipertahankan.");
    slugs.add(slug);

    const kind = label(raw.kind);
    const windows = list(raw.windows).map((window) => ({
      open: text(window?.open, 16), close: text(window?.close, 16), label: label(window?.label),
      repeat: window?.repeat === true || /^\d\d-\d\d$/.test(window?.open || window?.close),
    }));
    const semester = [0, 1].map((i) => Math.round(bounded(raw.rules?.semester?.[i], 1, 8, i ? 8 : 1)));
    const rules = {
      semester,
      ipk: bounded(raw.rules?.ipk, 0, 4, 0),
      income: label(raw.rules?.income),
      achievement: label(raw.rules?.achievement),
      kelas: [...new Set(list(raw.rules?.kelas).map(label).filter(Boolean))],
    };
    if (visible && (windows.some((window) => !validWindow(window)) || semester[0] > semester[1])) fail("Periksa rentang tanggal dan semester.");
    if (visible && (["income", "achievement"].some((key) => rules[key] && !choiceValid(key, rules[key])) || (kind && !choiceValid("kind", kind)) || rules.kelas.some((key) => !choiceValid("kelas", key)))) {
      fail("Periksa kategori atau pilihan syarat yang telah dihapus.");
    }

    const reg = raw.registration ?? {};
    const mode = reg.mode === "form" ? "form" : "link";
    const availability = ["manual", "scheduled"].includes(reg.availability) ? reg.availability : "closed";
    const href = text(reg.href, 2000);
    const accepting = visible && availability !== "closed";
    const previousHref = live?.items.find((item) => item.id === id)?.registration.href;
    if (accepting && mode === "link" && !safeLink(href, href !== previousHref)) fail("Isi tautan pendaftaran HTTP(S) yang valid.");
    if (accepting && availability === "scheduled" && !windows.length) fail("Tambahkan periode sebelum memilih buka terjadwal.");
    let form;
    try {
      form = validateForm(reg.form ?? blankForm(), accepting && mode === "form");
      for (const [key, value] of Object.entries(FORM_FEEDBACK)) form[key] = text(reg.form?.[key] ?? value);
      form.validation = Object.fromEntries(Object.entries(ANSWER_MESSAGES).map(([key, value]) => [key, text(reg.form?.validation?.[key] ?? value)]));
    } catch (error) { fail(error.message); }
    return {
      id, slug, name, kind, windows, rules,
      org: label(raw.org), mono: text(raw.mono, 3), lead: text(raw.lead), coverage: Math.round(bounded(raw.coverage, 0, 100, 0)),
      living: Boolean(raw.living), sample: Boolean(raw.sample), hidden: Boolean(raw.hidden),
      covers: list(raw.covers).map((item) => text(item)).filter(Boolean),
      docs: list(raw.docs).map((item) => text(item)).filter(Boolean),
      keep: list(raw.keep).map((item) => ({ clause: text(item?.clause), plain: text(item?.plain) })).filter((item) => item.clause || item.plain),
      registration: { mode, availability, href, form },
    };
  });

  const links = (value) => list(value).map((item) => ({ label: label(item?.label), href: text(item?.href, 2000), note: text(item?.note) }));
  const obligationsLinks = links(input.obligationsLinks);
  const walletLinks = links(input.walletLinks);
  if (publish && [...obligationsLinks, ...walletLinks].some((item) => !item.label || !safeLink(item.href))) throw new Error("Isi judul dan URL yang valid pada tautan rujukan.");
  const notice = input.notice ?? {};
  return {
    copy, blocks, choices, items, obligationsLinks, walletLinks,
    assets: {
      heroPose: BEASISWA_POSES.includes(input.assets?.heroPose) ? input.assets.heroPose : "",
      walletArt: BEASISWA_ART.includes(input.assets?.walletArt) ? input.assets.walletArt : "",
    },
    notice: { mode: ["manual", "off"].includes(notice.mode) ? notice.mode : "auto", title: label(notice.title), body: text(notice.body) },
    eligibility: { warningIpk: bounded(input.eligibility?.warningIpk, 0, 4, 2.75), showWarning: input.eligibility?.showWarning === true },
  };
}

export function resolveBeasiswa(value) {
  const links = (items) => items.filter((item) => item.label && safeLink(item.href));
  return {
    ...value,
    obligationsLinks: links(value.obligationsLinks), walletLinks: links(value.walletLinks),
    items: value.items.filter((item) => !item.hidden && item.name && SLUG.test(item.slug)).map((item) => ({
      ...item,
      monogram: item.mono || initials(item.name) || "B",
      kindLabel: value.choices.kind.find((entry) => entry.key === item.kind)?.label ?? "",
      keep: item.keep.filter((entry) => entry.clause),
      windows: item.windows.filter(validWindow),
      registration: { ...item.registration, href: safeLink(item.registration.href) },
    })),
  };
}

export function cleanProfile(raw, choices) {
  const value = { ...DEFAULT_PASSPORT, ...raw };
  return {
    ipk: Math.round(bounded(value.ipk, 0, 4, DEFAULT_PASSPORT.ipk) * 100) / 100,
    semester: Math.round(bounded(value.semester, 1, 8, DEFAULT_PASSPORT.semester)),
    ...Object.fromEntries(["income", "achievement", "kelas"].map((key) => [key,
      choices[key].find((item) => item.key === value[key])?.key ?? choices[key][0]?.key ?? "",
    ])),
  };
}

export const ipkLabel = (number) => number.toFixed(2).replace(".", ",");

export function assess(item, profile, choices, copy) {
  const { rules: r } = item;
  const checks = [];
  function add(key, label, ok, gap, soft = false) {
    checks.push({ key, label, ok, gap: ok ? null : gap, soft });
  }
  if (r.ipk) {
    const gap = r.ipk - profile.ipk;
    add("ipk", phrase(copy.ruleIpk, { ipk: ipkLabel(r.ipk) }), gap <= 0.0001, phrase(copy.gapIpk, { ipk: ipkLabel(gap) }), gap <= 0.25);
  }
  const [min, max] = r.semester;
  const early = profile.semester < min;
  add("semester", phrase(copy.ruleSemester, { semester: min === max ? min : `${min}–${max}` }), !early && profile.semester <= max,
    phrase(early ? copy.laterSemester : copy.maxSemester, { semester: early ? min : max }), early);
  for (const key of ["income", "achievement"]) {
    const target = choices[key].findIndex((option) => option.key === r[key]);
    if (target < 0) continue;
    const current = choices[key].findIndex((option) => option.key === profile[key]);
    const name = choices[key][target].label;
    if (key === "income") add(key, phrase(copy.ruleIncome, { penghasilan: name.replace(/^<\s*/, "") }), current >= 0 && current <= target, copy.gapIncome);
    else add(key, phrase(copy.ruleAchievement, { prestasi: name.toLowerCase() }), current >= target, copy.gapAchievement, true);
  }
  if (r.kelas.length) add("kelas", phrase(copy.ruleClass, { kelas: r.kelas.map((key) => choices.kelas.find((option) => option.key === key)?.label).filter(Boolean).join(" / ") }), r.kelas.includes(profile.kelas), copy.gapClass);
  const fails = checks.filter((check) => !check.ok);
  return { status: !fails.length ? "layak" : fails.length === 1 && fails[0].soft ? "hampir" : "belum", checks, gap: fails[0]?.gap ?? null };
}
