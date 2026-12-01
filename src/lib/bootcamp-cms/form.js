export const FIELD_TYPES = {
  text: "Teks singkat",
  textarea: "Paragraf",
  email: "Email",
  tel: "Nomor telepon",
  number: "Angka",
  date: "Tanggal",
  radio: "Pilihan tunggal",
  select: "Dropdown",
  multiselect: "Pilihan jamak",
  checkbox: "Persetujuan",
  file: "Unggah berkas",
};

export const SINGLE_CHOICE = ["radio", "select"];
export const CHOICE_TYPES = [...SINGLE_CHOICE, "multiselect"];
export const MAX_UPLOAD_BYTES = 4_000_000;
export const FILE_TYPES = ["application/pdf", "image/jpeg", "image/png"];
export const MAX_FILES = 10;
export const registrationLink = (kind, slug, revision) => revision
  ? `/admin/bootcamp/pratinjau?revisi=${encodeURIComponent(revision)}&jenis=${kind}&program=${encodeURIComponent(slug)}`
  : `/bootcamp/daftar/${kind}/${encodeURIComponent(slug)}`;
export const KEY = /^[a-zA-Z0-9_][a-zA-Z0-9_-]{0,79}$/;
const CONTACT_TYPES = { name: "text", email: "email", phone: "tel", nim: "text", audience: "select" };
export const CONTACT_LABELS = { name: "Nama", email: "Email", phone: "Telepon", nim: "NIM", audience: "Kategori" };
export const contactColumns = (type) => Object.keys(CONTACT_TYPES).filter((key) => CONTACT_TYPES[key] === type || key === "audience" && SINGLE_CHOICE.includes(type));
const ID_REJECT = new Set(["__proto__", "constructor", "prototype", "website"]);
export const validKey = (value) => typeof value === "string" && KEY.test(value) && !ID_REJECT.has(value);
export const textValue = (value, max = 240) => typeof value === "string" ? value.trim().slice(0, max) : "";
export const safeLink = (value, external = false) => {
  const text = textValue(value, 2000);
  if (!external && /^\/(?![\/\\])[^\\\u0000-\u0020]*$/.test(text)) return text;
  try {
    const url = new URL(text);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? text : "";
  } catch { return ""; }
};

export function realDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00Z");
  return !Number.isNaN(+parsed) && parsed.toISOString().slice(0, 10) === value;
}

export const FORM_TEXT = {
  title: "",
  description: "",
  success: "Pendaftaran tersimpan.",
  previous: "Kembali",
  next: "Lanjut",
  submit: "Kirim pendaftaran",
  returnLabel: "Kembali ke detail program",
  closed: "Pendaftaran sedang ditutup.",
  changed: "Pengaturan pendaftaran sudah berubah. Muat ulang untuk memakai versi terbaru.",
  fileHelp: "PDF, JPG, atau PNG. Total maksimal 4 MB.",
  step: "Bagian {current} dari {total}",
  choose: "Pilih jawaban",
};

export function contactQuestions(includeNim = true) {
  const audience = ["Mahasiswa", "Calon mahasiswa", "Alumni", "Umum"].map((label, i) => ({ id: `audience_${i}`, label }));
  return [
    { id: "name", type: "text", label: "Nama lengkap", required: true, contact: "name" },
    { id: "email", type: "email", label: "Email", required: true, contact: "email" },
    { id: "phone", type: "tel", label: "WhatsApp / nomor HP", required: true, contact: "phone" },
    { id: "audience", type: "select", label: "Kategori pendaftar", required: true, options: audience, contact: "audience" },
    ...(includeNim ? [{ id: "nim", type: "text", label: "NIM", required: true, condition: { field: "audience", option: "audience_0" }, contact: "nim" }] : []),
  ];
}

export function initialForm(fields) {
  const used = new Set();
  const questions = Array.isArray(fields) && fields.length ? fields.filter((field) => field?.label && Object.hasOwn(FIELD_TYPES, field.type)).map((field, index) => {
    let id = validKey(field.key) && !used.has(field.key) ? field.key : `legacy_${index}`;
    while (used.has(id)) id += "_";
    used.add(id);
    return {
      id, type: field.type, label: field.label, hint: field.placeholder || "", required: Boolean(field.required),
      contact: contactColumns(field.type).includes(field.key) ? field.key : "",
      options: (Array.isArray(field.options) ? field.options : []).map((label, i) => ({ id: `option_${i}`, label })),
      multiple: field.type === "file",
    };
  }) : contactQuestions();
  return { ...FORM_TEXT, sections: [{ id: "first", title: "", description: "", questions: questions.length ? questions : contactQuestions() }] };
}

export function validateForm(form, publish = false) {
  if (!form || !Array.isArray(form.sections) || form.sections.length > 20) throw new Error("Gunakan maksimal 20 bagian formulir.");
  const keys = new Set();
  const previous = new Map();
  let total = 0;
  let hasUnconditionalQuestion = false;
  const checkId = (id) => {
    if (!validKey(id) || keys.has(id)) throw new Error("ID bagian atau pertanyaan tidak valid atau duplikat.");
    keys.add(id);
    return id;
  };
  const conditionOf = (value) => {
    if (!value?.field) return null;
    const valid = previous.get(value.field)?.has(value.option);
    if (publish && !valid) throw new Error("Aturan tampil harus memakai opsi dari pertanyaan pilihan tunggal sebelumnya.");
    return { field: textValue(value.field, 80), option: textValue(value.option, 80) };
  };
  const sections = form.sections.map((section) => {
    const id = checkId(section?.id);
    const condition = conditionOf(section.condition);
    if (!Array.isArray(section.questions)) throw new Error("Daftar pertanyaan tidak valid.");
    const questions = section.questions.map((field) => {
      const id = checkId(field?.id);
      if (++total > 100) throw new Error("Gunakan maksimal 100 pertanyaan.");
      const type = field.type;
      if (!Object.hasOwn(FIELD_TYPES, type)) throw new Error("Tipe pertanyaan tidak dikenal.");
      const label = textValue(field.label);
      if (publish && !label) throw new Error("Isi label setiap pertanyaan.");
      const fieldCondition = conditionOf(field.condition);
      const optionIds = new Set();
      const options = CHOICE_TYPES.includes(type) ? (Array.isArray(field.options) ? field.options : []).map((option) => {
        if (!validKey(option?.id) || optionIds.has(option.id)) throw new Error("ID pilihan duplikat atau tidak valid.");
        optionIds.add(option.id);
        return { id: option.id, label: textValue(option.label) };
      }) : [];
      if (options.length > 40 || publish && CHOICE_TYPES.includes(type) && (!options.length || options.some((option) => !option.label) || new Set(options.map((option) => option.label)).size !== options.length)) {
        throw new Error("Isi pilihan jawaban yang berbeda. Maksimal 40 pilihan per pertanyaan.");
      }
      if (SINGLE_CHOICE.includes(type)) previous.set(id, optionIds);
      if (!condition && !fieldCondition) hasUnconditionalQuestion = true;
      const contact = contactColumns(type).includes(field.contact) ? field.contact : "";
      return { id, type, label, hint: textValue(field.hint, 500), required: Boolean(field.required), condition: fieldCondition, options, contact, multiple: type === "file" && Boolean(field.multiple) };
    });
    return { id, title: textValue(section.title), description: textValue(section.description, 1200), condition, questions };
  });
  if (publish && !hasUnconditionalQuestion) throw new Error("Tambahkan setidaknya satu pertanyaan yang selalu tampil.");
  const copy = Object.fromEntries(Object.keys(FORM_TEXT).map((key) => [key, textValue(form[key] ?? FORM_TEXT[key], 1600)]));
  if (publish && ["success", "previous", "next", "submit", "returnLabel", "closed", "changed", "step", "fileHelp", "choose"].some((key) => !copy[key])) {
    throw new Error("Isi label aksi dan pesan formulir sebelum diterbitkan.");
  }
  return { ...copy, sections };
}

export function visibleForm(sections, answers) {
  const visible = new Set();
  const matches = (condition) => !condition || visible.has(condition.field) && answers[condition.field] === condition.option;
  const result = [];
  for (const section of sections) {
    if (!matches(section.condition)) continue;
    const questions = section.questions.filter((field) => {
      if (!matches(field.condition)) return false;
      visible.add(field.id);
      return true;
    });
    if (questions.length) result.push({ ...section, questions });
  }
  return result;
}

export const ANSWER_MESSAGES = {
  fileRequired: "Unggah berkas untuk pertanyaan ini.",
  fileCount: "Jumlah berkas melebihi batas.",
  fileType: "Gunakan berkas PDF, JPG, atau PNG.",
  fileContents: "Isi berkas tidak sesuai dengan jenisnya.",
  consentRequired: "Centang persetujuan ini.",
  answerRequired: "Isi pertanyaan ini.",
  consentInvalid: "Persetujuan tidak valid.",
  choiceInvalid: "Pilihan jawaban tidak valid.",
  textInvalid: "Periksa isi atau panjang jawaban.",
  emailInvalid: "Tulis alamat email yang valid.",
  phoneInvalid: "Tulis nomor telepon yang valid.",
  numberInvalid: "Tulis angka yang valid.",
  dateInvalid: "Pilih tanggal yang valid.",
};

export function validateAnswer(field, raw, files = [], messages = ANSWER_MESSAGES) {
  const message = (key) => messages[key] || ANSWER_MESSAGES[key];
  const empty = raw === undefined || raw === "" || raw === false || Array.isArray(raw) && !raw.length;
  if (field.type === "file") {
    if (field.required && !files.length) return message("fileRequired");
    if (files.length > (field.multiple ? MAX_FILES : 1)) return message("fileCount");
    if (files.some((file) => !file.size || !FILE_TYPES.includes(file.type))) return message("fileType");
    return "";
  }
  if (empty) return field.required ? message(field.type === "checkbox" ? "consentRequired" : "answerRequired") : "";
  if (field.type === "checkbox") return raw === true ? "" : message("consentInvalid");
  if (field.type === "multiselect") {
    return Array.isArray(raw) && new Set(raw).size === raw.length && raw.every((id) => field.options.some((option) => option.id === id)) ? "" : message("choiceInvalid");
  }
  if (typeof raw !== "string" || raw.length > (field.type === "textarea" ? 4000 : 500) || !raw.trim()) return message("textInvalid");
  const value = raw.trim();
  if (SINGLE_CHOICE.includes(field.type) && !field.options.some((option) => option.id === value)) return message("choiceInvalid");
  if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return message("emailInvalid");
  if (field.type === "tel" && !/^\+?[\d ().-]{8,24}$/.test(value)) return message("phoneInvalid");
  if (field.type === "number" && !Number.isFinite(Number(value))) return message("numberInvalid");
  if (field.type === "date" && !realDate(value)) return message("dateInvalid");
  return "";
}

export function displayAnswer(field, raw) {
  if (CHOICE_TYPES.includes(field.type)) {
    const labels = field.options.filter((option) => Array.isArray(raw) ? raw.includes(option.id) : raw === option.id).map((option) => option.label);
    return field.type === "multiselect" ? labels : labels[0] ?? "";
  }
  if (field.type === "checkbox") return raw === true;
  return typeof raw === "string" ? raw.trim() : "";
}
