import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { Prisma } from "@prisma/client";
import { cache } from "react";
import prisma from "@/lib/prisma";
import { getDosenData } from "@/lib/dosen-cms/server";
import { readPublicKonversiRules } from "@/lib/konversi-cms/server";
import { DRAFT, LEGACY, LIVE, bootcampCopy, initialBootcamp, readProgram, resolveBootcamp, validateBootcamp } from "./schema";

export class BootcampConflict extends Error {}
export class BootcampValidation extends Error {}

async function readRows(db, withDraft = false) {
  const rows = await db.pageContent.findMany({ where: { section: { in: withDraft ? [LIVE, DRAFT, LEGACY] : [LIVE, LEGACY] } } });
  const legacy = rows.find((row) => row.section === LEGACY && row.isActive) ?? null;
  const parse = (key) => {
    const row = rows.find((entry) => entry.section === key);
    return row ? JSON.parse(row.data) : null;
  };
  return { legacy, draft: parse(DRAFT), live: parse(LIVE) };
}

function snapshot({ legacy, draft, live }) {
  const current = live?.value ?? initialBootcamp(legacy);
  const editable = draft?.value ?? current;
  return {
    value: { ...editable, copy: bootcampCopy(editable.copy) },
    revision: draft?.revision ?? live?.revision ?? `awal:${legacy?.updatedAt.toISOString() ?? "default"}`,
    draftAt: draft?.at ?? null,
    publishedAt: live?.at ?? null,
    publishedIds: publishedIds(current),
  };
}

function publishedIds(value) {
  return [...value.bootcamps, ...value.courses].filter((item) => item.slug).map((item) => item.id);
}

export async function bootcampSnapshot() {
  return snapshot(await readRows(prisma, true));
}

export async function readPublishedBootcamp(db = prisma) {
  const { legacy, live } = await readRows(db);
  return live?.value ?? initialBootcamp(legacy);
}

async function withReferences(value) {
  const [dosen, conversionRules] = await Promise.all([
    value.mentors.auto ? getDosenData() : undefined,
    readPublicKonversiRules(),
  ]);
  return resolveBootcamp({ ...value, copy: bootcampCopy(value.copy) }, { dosen, conversionRules });
}

export const readBootcampPage = cache(async () => {
  try {
    return await withReferences(await readPublishedBootcamp());
  } catch (error) {
    if (process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD) throw error;
    console.warn("[bootcamp-cms] prerender memakai konten awal:", error.code ?? error.name);
    return resolveBootcamp(initialBootcamp());
  }
});

async function readDraft(revision) {
  const state = await bootcampSnapshot();
  if (!state.draftAt || state.revision !== revision) throw new BootcampConflict("Draf sudah berubah. Buka ulang pratinjau dari CMS.");
  return state.value;
}

export async function readBootcampPreview(revision) {
  return withReferences(await readDraft(revision));
}

export async function readBootcampDraftProgram(revision, kind, slug) {
  const item = readProgram(await readDraft(revision), kind, slug);
  if (!item) throw new BootcampConflict("Program tidak tampil dalam draf.");
  return { title: item.title, ...item.registration };
}

export async function writeBootcamp(action, revision, input) {
  return prisma.$transaction(async (db) => {
    const rows = await readRows(db, true);
    const state = snapshot(rows);
    if (revision !== state.revision) throw new BootcampConflict("Versi di server sudah berubah.");
    if (action === "discard") {
      await db.pageContent.deleteMany({ where: { section: DRAFT } });
      return snapshot({ ...rows, draft: null });
    }
    const publish = action === "publish";
    if (publish && !rows.draft) throw new BootcampValidation("Simpan draf sebelum menerbitkan.");
    let value;
    try {
      value = validateBootcamp(publish ? state.value : input, { publish, live: rows.live?.value ?? initialBootcamp(rows.legacy) });
    } catch (error) {
      throw new BootcampValidation(error.message);
    }
    const next = { value, revision: randomUUID(), at: new Date().toISOString() };
    const section = publish ? LIVE : DRAFT;
    const data = { data: JSON.stringify(next), isActive: false };
    await db.pageContent.upsert({ where: { section }, create: { section, ...data }, update: data });
    if (publish) await db.pageContent.deleteMany({ where: { section: DRAFT } });
    return snapshot(publish ? { ...rows, live: next, draft: null } : { ...rows, draft: next });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function readRegistration(kind, slug, db = prisma) {
  const item = readProgram(await readPublishedBootcamp(db), kind, slug);
  if (!item) return null;
  const { id, title, lead, registration } = item;
  const revision = createHash("sha256").update(JSON.stringify([id, registration])).digest("hex");
  return { title, lead, href: registration.href, form: registration.form, mode: registration.mode, revision };
}
