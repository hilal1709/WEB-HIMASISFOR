import "server-only";
import { randomUUID } from "node:crypto";
import { cache } from "react";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { CONTACT } from "@/lib/layanan-content";
import { readLayananPage } from "@/lib/layanan-cms/server";
import { DRAFT, KONTAK_SECTIONS, LEGACY, LIVE, initialKontak, resolveKontak, validateKontak } from "./schema";

export class KontakConflict extends Error {}

async function readRows(db, drafts = false) {
  const rows = await db.pageContent.findMany({ where: { section: { in: drafts ? KONTAK_SECTIONS : [LEGACY, LIVE] } } });
  const revision = (section) => {
    const row = rows.find((entry) => entry.section === section);
    if (!row) return null;
    const data = JSON.parse(row.data);
    if (!data?.value || typeof data.revision !== "string") throw new Error(`Revisi Kontak tidak valid (${section}).`);
    return data;
  };
  return { legacy: rows.find((row) => row.section === LEGACY && row.isActive), live: revision(LIVE), draft: revision(DRAFT) };
}

function snapshot({ legacy, live, draft }) {
  return {
    value: draft?.value ?? live?.value ?? initialKontak(legacy),
    revision: draft?.revision ?? live?.revision ?? `awal:${legacy?.updatedAt.toISOString() ?? "default"}`,
    draftAt: draft?.at ?? null,
    publishedAt: live?.at ?? null,
  };
}

const linkedContact = cache(async () => {
  try {
    return (await readLayananPage()).contact;
  } catch (error) {
    console.warn("[kontak-cms] kontak layanan", error.code ?? error.name);
    return CONTACT;
  }
});

export const readKontakConfig = cache(async () => {
  try {
    const { legacy, live } = await readRows(prisma);
    return live?.value ?? initialKontak(legacy);
  } catch (error) {
    console.warn("[kontak-cms] konten publik", error.code ?? error.name);
    return initialKontak();
  }
});

export const readPublishedKontak = cache(async () => {
  const [value, linked] = await Promise.all([readKontakConfig(), linkedContact()]);
  return resolveKontak(value, linked);
});

export async function readKontakSnapshot() {
  const [rows, linked] = await Promise.all([readRows(prisma, true), linkedContact()]);
  return { ...snapshot(rows), linked };
}

export async function readKontakPreview(revision) {
  const state = await readKontakSnapshot();
  if (state.revision !== revision) throw new KontakConflict("Draf sudah berubah. Buka kembali pratinjau dari editor.");
  return resolveKontak(state.value, state.linked);
}

export async function writeKontak(action, revision, input) {
  const [state, linked] = await Promise.all([
    prisma.$transaction(async (db) => {
      const rows = await readRows(db, true);
      const state = snapshot(rows);
      if (revision !== state.revision) throw new KontakConflict("Versi di server sudah berubah.");
      if (action === "discard") {
        await db.pageContent.deleteMany({ where: { section: DRAFT } });
        return snapshot({ ...rows, draft: null });
      }
      const publish = action === "publish";
      if (publish && !rows.draft) throw new KontakConflict("Simpan draf sebelum menerbitkan.");
      const value = validateKontak(publish ? state.value : input, { publish });
      const next = { value, revision: randomUUID(), at: new Date().toISOString() };
      const section = publish ? LIVE : DRAFT;
      const data = { data: JSON.stringify(next), isActive: false };
      await db.pageContent.upsert({ where: { section }, update: data, create: { section, ...data } });
      if (publish) await db.pageContent.deleteMany({ where: { section: DRAFT } });
      return snapshot(publish ? { ...rows, live: next, draft: null } : { ...rows, draft: next });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }),
    linkedContact(),
  ]);
  return { ...state, linked };
}
