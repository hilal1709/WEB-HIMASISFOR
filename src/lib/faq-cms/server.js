import "server-only";
import { randomUUID } from "node:crypto";
import { cache } from "react";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { mergeKontak } from "@/lib/kontak-content";
import { DRAFT, FAQ_SECTIONS, LEGACY, LIVE, initialFaq, resolveFaq, validateFaq } from "./schema";

export class FaqConflict extends Error {}

async function readRows(db, includeDraft = false) {
  const rows = await db.pageContent.findMany({
    where: { section: { in: includeDraft ? FAQ_SECTIONS : [LEGACY, LIVE] } },
  });
  const record = (section) => {
    const row = rows.find((entry) => entry.section === section);
    if (!row) return null;
    const data = JSON.parse(row.data);
    if (!data?.value || typeof data.revision !== "string") throw new Error(`Revisi FAQ tidak valid (${section}).`);
    return data;
  };
  return {
    legacy: rows.find((entry) => entry.section === LEGACY && entry.isActive),
    live: record(LIVE), draft: record(DRAFT),
  };
}

function snapshot({ legacy, live, draft }) {
  return {
    value: draft?.value ?? live?.value ?? initialFaq(legacy),
    revision: draft?.revision ?? live?.revision ?? `awal:${legacy?.updatedAt.toISOString() ?? "default"}`,
    draftAt: draft?.at ?? null,
    publishedAt: live?.at ?? null,
  };
}

export const readPublishedFaq = cache(async () => {
  const { live, legacy } = await readRows(prisma);
  return resolveFaq(live?.value ?? initialFaq(legacy));
});

export const readFaqDesks = cache(async () => {
  try {
    const row = await prisma.pageContent.findUnique({ where: { section: "kontak" } });
    return mergeKontak(row?.isActive ? row : null).desks;
  } catch (error) {
    console.warn("[faq-cms] kontak", error.code ?? error.name);
    return mergeKontak(null).desks;
  }
});

export async function readFaqSnapshot() {
  return snapshot(await readRows(prisma, true));
}

export async function readFaqPreview(revision) {
  const state = await readFaqSnapshot();
  if (!state.draftAt || revision !== state.revision) throw new FaqConflict("Draf sudah berubah. Buka kembali pratinjau dari CMS.");
  return resolveFaq(state.value);
}

export async function writeFaq(action, revision, input) {
  return prisma.$transaction(async (db) => {
    const rows = await readRows(db, true);
    const state = snapshot(rows);
    if (state.revision !== revision) throw new FaqConflict("Versi di server sudah berubah.");
    if (action === "discard") {
      await db.pageContent.deleteMany({ where: { section: DRAFT } });
      return snapshot({ ...rows, draft: null });
    }
    const publish = action === "publish";
    if (publish && !rows.draft) throw new FaqConflict("Simpan draf sebelum menerbitkan.");
    const value = validateFaq(publish ? state.value : input, { publish });
    const next = { value, revision: randomUUID(), at: new Date().toISOString() };
    const section = publish ? LIVE : DRAFT;
    const data = { data: JSON.stringify(next), isActive: false };
    await db.pageContent.upsert({ where: { section }, create: { section, ...data }, update: data });
    if (publish) await db.pageContent.deleteMany({ where: { section: DRAFT } });
    return snapshot(publish ? { ...rows, live: next, draft: null } : { ...rows, draft: next });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
