import { ANSWER_MESSAGES, displayAnswer, MAX_FILES, MAX_UPLOAD_BYTES, validateAnswer, visibleForm } from "./form.js";

export const REGISTRATION_STATUSES = ["baru", "dihubungi", "selesai", "dibatalkan"];
const contacts = ["name", "email", "phone", "nim", "audience"];
const clip = (value, max) => String(value ?? "").trim().slice(0, max);
export const FILE_INFO = { id: true, questionKey: true, name: true };
export const fileSelect = { orderBy: { id: "asc" }, select: FILE_INFO };

export function filtersFor(searchParams) {
  const status = searchParams.get("status");
  const kind = searchParams.get("kind");
  const slug = clip(searchParams.get("program"), 160);
  const q = clip(searchParams.get("q"), 100);
  const validStatus = REGISTRATION_STATUSES.includes(status);
  const where = {
    ...(kind === "legacy" ? { programType: null } : ["bootcamp", "course"].includes(kind) ? { programType: kind } : {}),
    ...(slug ? { courseSlug: slug } : {}),
    ...(q ? { OR: ["name", "email", "courseTitle"].map((key) => ({ [key]: { contains: q, mode: "insensitive" } })) } : {}),
  };
  return { base: where, where: { ...where, ...(validStatus ? { status } : {}) } };
}

function json(value, fallback) {
  try { return value ? JSON.parse(value) : fallback; } catch { return fallback; }
}

export function responsesFor(row) {
  const raw = json(row.answers, []);
  if (row.formRevision) return Array.isArray(raw) ? raw : [];
  if (!raw || typeof raw !== "object") return [];
  return Object.entries(raw).map(([key, value]) => ({ key, label: key, value }));
}

export const legacyDocumentsFor = (row) => {
  const result = json(row.documents, []);
  return Array.isArray(result) ? result : [];
};

export function answerText(value) {
  if (value === true) return "Ya";
  if (value === false) return "Tidak";
  if (Array.isArray(value)) return value.join(", ");
  if (value == null) return "";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

export function csvCell(value) {
  let text = String(value ?? "");
  if (/^[\t\r\n]|^\s*[=+@\-]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function registrationCsvRows(row) {
  const answers = responsesFor(row);
  const columns = [row.id, row.programType ?? "legacy", row.courseTitle, new Date(row.createdAt).toISOString(), row.status, ...contacts.map((key) => row[key])];
  const lines = answers.map(({ key, label, value }) => {
    const files = row.files?.filter((file) => file.questionKey === key).map((file) => file.name).join(", ");
    return [...columns, label, files || answerText(value)];
  });
  const legacy = legacyDocumentsFor(row);
  if (legacy.length) lines.push([...columns, "Berkas", legacy.map((document) => document.name).join(", ")]);
  return (lines.length ? lines : [[...columns, "", ""]]).map((line) => line.map(csvCell).join(",") + "\r\n").join("");
}

export async function collectRegistration(formData, form) {
  let supplied;
  try { supplied = JSON.parse(String(formData.get("answers") || "{}")); } catch { return { errors: { form: "Format jawaban tidak valid." } }; }
  if (!supplied || Array.isArray(supplied) || typeof supplied !== "object") return { errors: { form: "Format jawaban tidak valid." } };
  const fields = visibleForm(form.sections, supplied).flatMap((section) => section.questions);
  const visible = new Set(fields.map((field) => field.id));
  const files = new Map();
  let uploadBytes = 0;
  let count = 0;
  for (const [key, file] of formData.entries()) {
    if (typeof file === "string") continue;
    const id = key.startsWith("documents_") ? key.slice(10) : "";
    if (!visible.has(id)) continue;
    uploadBytes += file.size;
    count++;
    if (!files.has(id)) files.set(id, []);
    files.get(id).push(file);
  }
  if (uploadBytes > MAX_UPLOAD_BYTES || count > MAX_FILES) return { errors: { form: "Unggah maksimal 10 berkas dengan total 4 MB." } };
  const errors = {};
  const answers = [];
  const contact = Object.fromEntries(contacts.map((key) => [key, null]));
  const uploads = [];
  for (const field of fields) {
    const raw = Object.hasOwn(supplied, field.id) ? supplied[field.id] : undefined;
    const fieldFiles = field.type === "file" ? files.get(field.id) ?? [] : [];
    const error = validateAnswer(field, raw, fieldFiles, form.validation);
    if (error) {
      errors[field.id] = error;
      continue;
    }
    const value = field.type === "file" ? fieldFiles.map((file) => clip(file.name, 180)) : displayAnswer(field, raw);
    answers.push({ key: field.id, label: field.label, value });
    if (field.contact && value) contact[field.contact] = String(value);
    for (const file of fieldFiles) {
      const data = new Uint8Array(await file.arrayBuffer());
      const signatures = {
        "application/pdf": [37, 80, 68, 70, 45],
        "image/jpeg": [255, 216, 255],
        "image/png": [137, 80, 78, 71, 13, 10, 26, 10],
      };
      if (!signatures[file.type].every((byte, index) => data[index] === byte)) {
        errors[field.id] = form.validation?.fileContents || ANSWER_MESSAGES.fileContents;
      } else {
        uploads.push({ questionKey: field.id, name: clip(file.name, 180) || "Berkas", mime: file.type, data });
      }
    }
  }
  return { errors, answers, contact, uploads };
}
