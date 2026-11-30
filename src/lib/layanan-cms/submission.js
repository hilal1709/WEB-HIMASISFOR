import { fillLayanan, LAYANAN_COPY } from "./copy.js";
import { safeSiteLink } from "./schema.js";

const clip = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const normalizeNim = (value) => String(value ?? "").replace(/\D/g, "");

export function isFieldValue(field, value) {
  if (field.type === "select") return field.options.includes(value);
  if (field.type === "date") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + "T00:00:00Z");
    return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
  }
  return true;
}

export function compatibleAnswers(service, fields, previousFields) {
  return Object.fromEntries((service?.fields ?? []).flatMap((field) => {
    const value = fields?.[field.name];
    const before = previousFields?.find(({ name }) => name === field.name);
    return typeof value === "string" && (!before || before.type === field.type) && isFieldValue(field, value) ? [[field.name, value]] : [];
  }));
}

/** Shared by the wizard and the submission endpoint. */
export function validateLayananSubmission(form, service, copy = LAYANAN_COPY, { confirm = true } = {}) {
  const messages = copy.validasi;
  const errors = {};
  if (!service) errors.serviceKey = messages.layanan;

  const name = clip(form?.name, 120);
  const nim = normalizeNim(form?.nim);
  const email = clip(form?.email, 160).toLowerCase();
  const phone = service?.phoneMode === "hidden" ? "" : clip(form?.phone, 20).replace(/[^\d+]/g, "");
  const attachment = service?.attachmentMode === "hidden" ? "" : clip(form?.attachment, 500);
  if (name.length < 3) errors.name = messages.nama;
  if (nim.length < 8 || nim.length > 12) errors.nim = messages.nim;
  if (!EMAIL.test(email)) errors.email = messages.email;
  if (phone && !/^\+?\d{9,16}$/.test(phone)) errors.phone = messages.whatsapp;
  if (!phone && service?.phoneMode === "required") errors.phone = fillLayanan(messages.wajib, { label: copy.formulir.whatsapp });
  if (attachment && (!/^https?:\/\//i.test(attachment) || !safeSiteLink(attachment, true))) errors.attachment = messages.lampiran;
  if (!attachment && service?.attachmentMode === "required") errors.attachment = fillLayanan(messages.wajib, { label: copy.formulir.lampiran });
  if (confirm && form?.confirm !== true) errors.confirm = messages.pernyataan;

  const fields = {};
  for (const field of service?.fields ?? []) {
    const value = clip(form?.fields?.[field.name], field.type === "textarea" ? 1500 : 500);
    const path = `fields.${field.name}`;
    if (field.required && !value) errors[path] = fillLayanan(messages.wajib, { label: field.label });
    else if (value && !isFieldValue(field, value)) errors[path] = fillLayanan(field.type === "date" ? messages.tanggal : messages.opsi, { label: field.label });
    else if (value) fields[field.name] = value;
  }
  return {
    errors,
    value: { serviceKey: service?.key, name, nim, email, phone: phone || null, attachment: attachment || null, fields },
  };
}
