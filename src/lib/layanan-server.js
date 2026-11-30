/**
 * Utilitas server untuk pengajuan layanan akademik (dipakai hanya di route API).
 * Validasi manual tanpa dependensi, kode tiket acak, dan pembatas laju sederhana di memori.
 */
import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { ALL_STATUSES, estimateReady, jakartaClock } from "@/lib/layanan-content";
export { normalizeNim } from "@/lib/layanan-cms/submission";

// tanpa huruf/angka yang mudah tertukar (0/O, 1/I/L)
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function makeCode(now = new Date()) {
  const local = jakartaClock(now);
  const yymm = `${String(local.getUTCFullYear()).slice(2)}${String(local.getUTCMonth() + 1).padStart(2, "0")}`;
  const tail = Array.from(randomBytes(4), (b) => ALPHABET[b % ALPHABET.length]).join("");
  return `LA-${yymm}-${tail}`;
}

export const normalizeCode = (v) =>
  String(v ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .replace(/^LA(\d{4})([A-Z0-9]{4})$/, "LA-$1-$2");

export const noStore = (body, init = {}) =>
  NextResponse.json(body, { ...init, headers: { "Cache-Control": "no-store", ...(init.headers ?? {}) } });

/** Pembatas laju per kunci (IP + rute). Cukup untuk satu instans; di serverless tiap instans punya hitungan sendiri. */
const buckets = new Map();
export function rateLimit(key, { limit = 5, windowMs = 10 * 60 * 1000 } = {}) {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return { ok: false, retryAfter: Math.ceil((windowMs - (now - hits[0])) / 1000) };
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) buckets.clear();
  return { ok: true };
}

export const clientIp = (request) =>
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";

export const isStatus = (s) => ALL_STATUSES.some((x) => x.key === s);

export function safeJson(s) {
  try {
    const value = JSON.parse(s);
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

export const NEEDS_ACTION = ["perlu-perbaikan", "ditolak"];

export function requestSnapshot(service, date, hours) {
  return {
    title: service.title,
    channel: service.channel,
    output: service.output,
    estimate: estimateReady(service.sla, date, hours)?.toISOString() ?? null,
    fieldLabels: Object.fromEntries(service.fields.map((field) => [field.name, field.label])),
  };
}

export function requestDisplay(req, legacy) {
  if (req.serviceSnapshot?.title) return req.serviceSnapshot;
  const service = legacy?.services.find((item) => item.key === req.serviceKey);
  return service ? requestSnapshot(service, req.createdAt, legacy.hours) : { title: req.serviceKey, fieldLabels: {} };
}

/** Bentuk respons pelacak: tanpa email/telepon, nama belakang disingkat. */
export function publicView(req, legacy) {
  const service = requestDisplay(req, legacy);
  const mask = (n) =>
    n
      .split(/\s+/)
      .map((w, i) => (i === 0 ? w : `${w[0]}.`))
      .join(" ");
  const flagged = NEEDS_ACTION.includes(req.status);
  return {
    code: req.code,
    service: { key: req.serviceKey, title: service.title, channel: service.channel, output: service.output },
    name: mask(req.name),
    status: req.status,
    staffNote: flagged ? req.staffNote : null,
    createdAt: req.createdAt,
    updatedAt: req.updatedAt,
    estimate: service.estimate ?? null,
    events: req.events.map((e) => ({ status: e.status, note: e.note, at: e.createdAt })),
    // untuk "Ajukan ulang": isian khusus lama (tanpa data pribadi)
    fields: flagged ? safeJson(req.fields) : null,
    attachment: flagged ? req.attachment : null,
  };
}
