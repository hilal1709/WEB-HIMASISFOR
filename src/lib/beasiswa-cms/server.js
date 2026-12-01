import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { cache } from "react";
import prisma from "@/lib/prisma";
import { LEGACY, DRAFT, LIVE, initialBeasiswa, resolveBeasiswa, validateBeasiswa } from "./schema";
import { registrationOpen } from "./schedule";

export class BeasiswaConflict extends Error {}
export class BeasiswaValidation extends Error {}

async function readRows(db, withDraft = false) {
  const rows = await db.pageContent.findMany({ where: { section: { in: withDraft ? [LEGACY, LIVE, DRAFT] : [LEGACY, LIVE] } } });
  const record = (section) => {
    const row = rows.find((item) => item.section === section);
    return row ? JSON.parse(row.data) : null;
  };
  return { legacy: rows.find((row) => row.section === LEGACY && row.isActive), live: record(LIVE), draft: record(DRAFT) };
}

function snapshot({ legacy, live, draft }) {
  const published = live?.value ?? initialBeasiswa(legacy);
  return {
    value: draft?.value ?? published,
    revision: draft?.revision ?? live?.revision ?? `awal:${legacy?.updatedAt.toISOString() ?? "default"}`,
    draftAt: draft?.at ?? null,
    publishedAt: live?.at ?? null,
    publishedIds: published.items.filter((item) => item.slug).map((item) => item.id),
  };
}

const formRevision = ({ id, slug, name, registration }) => createHash("sha256").update(JSON.stringify([id, slug, name, registration.form])).digest("hex");

function pageValue(value) {
  const page = resolveBeasiswa(value);
  return { ...page, items: page.items.map((item) => ({
    ...item,
    registration: { ...item.registration, revision: item.registration.mode === "form" ? formRevision(item) : null },
  })) };
}

async function readPublished(db) {
  const { legacy, live } = await readRows(db);
  return live?.value ?? initialBeasiswa(legacy);
}

export const readBeasiswaPage = cache(async () => {
  try {
    return pageValue(await readPublished(prisma));
  } catch (error) {
    if (process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD) throw error;
    console.warn("[beasiswa-cms] prerender memakai konten awal:", error.code ?? error.name);
    return pageValue(initialBeasiswa());
  }
});

export async function beasiswaSnapshot() {
  return snapshot(await readRows(prisma, true));
}

export async function readBeasiswaPreview(revision) {
  const state = await beasiswaSnapshot();
  if (!state.draftAt || state.revision !== revision) throw new BeasiswaConflict("Draf sudah berubah. Buka ulang pratinjau dari CMS.");
  return pageValue(state.value);
}

export async function readOpenForm(slug, db = prisma, now = new Date()) {
  const value = await readPublished(db);
  const item = value.items.find((entry) => entry.slug === slug && entry.name);
  if (!item || item.registration.mode !== "form" || !registrationOpen(item, now)) return null;
  return { name: item.name, revision: formRevision(item), form: item.registration.form };
}

export function writeBeasiswa(action, revision, input) {
  return prisma.$transaction(async (db) => {
    const rows = await readRows(db, true);
    const state = snapshot(rows);
    if (revision !== state.revision) throw new BeasiswaConflict("Versi di server sudah berubah. Muat ulang draf.");
    if (action === "discard") {
      await db.pageContent.deleteMany({ where: { section: DRAFT } });
      return snapshot({ ...rows, draft: null });
    }
    const publish = action === "publish";
    if (publish && !rows.draft) throw new BeasiswaValidation("Simpan draf sebelum menerbitkan.");
    let value;
    try {
      value = validateBeasiswa(publish ? state.value : input, { publish, live: rows.live?.value ?? initialBeasiswa(rows.legacy) });
    } catch (error) {
      throw new BeasiswaValidation(error.message);
    }
    const version = { revision: randomUUID(), at: new Date().toISOString(), value };
    const section = publish ? LIVE : DRAFT;
    const data = { data: JSON.stringify(version), isActive: false };
    await db.pageContent.upsert({ where: { section }, update: data, create: { section, ...data } });
    if (publish) await db.pageContent.deleteMany({ where: { section: DRAFT } });
    return snapshot(publish ? { ...rows, live: version, draft: null } : { ...rows, draft: version });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
