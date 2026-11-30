import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { cache } from "react";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { DRAFT, LEGACY, LIVE, initialLayanan, resolveLayanan, validateLayanan } from "./schema";

export class LayananConflict extends Error {}

async function readRows(db, includeDraft = false) {
  const rows = await db.pageContent.findMany({
    where: { section: { in: includeDraft ? [LEGACY, LIVE, DRAFT] : [LEGACY, LIVE] } },
  });
  const legacy = rows.find((row) => row.section === LEGACY && row.isActive) ?? null;
  const record = (section) => {
    const row = rows.find((item) => item.section === section);
    return row ? JSON.parse(row.data) : null;
  };
  return { legacy, live: record(LIVE), draft: record(DRAFT) };
}

function snapshot({ legacy, live, draft }) {
  const current = live?.value ?? initialLayanan(legacy);
  return {
    value: draft?.value ?? current,
    revision: draft?.revision ?? live?.revision ?? `awal:${legacy?.updatedAt.toISOString() ?? "default"}`,
    draftAt: draft?.at ?? null,
    publishedAt: live?.at ?? null,
    publishedKeys: current.services.map(({ key }) => key),
  };
}

function withFormRevisions(value) {
  const resolved = resolveLayanan(value);
  return {
    ...resolved,
    services: resolved.services.map((service) => {
      const fields = service.fields.map(({ name, type, options, required, label, placeholder, hint }) =>
        [name, type, options ?? [], required === true, label, placeholder ?? "", hint ?? ""]);
      const formRevision = createHash("sha256").update(JSON.stringify([service.key, fields, service.phoneMode, service.attachmentMode])).digest("hex");
      return { ...service, formRevision };
    }),
  };
}

export async function readPublishedLayanan(db = prisma) {
  const { legacy, live } = await readRows(db);
  const legacyValue = initialLayanan(legacy);
  return { data: withFormRevisions(live?.value ?? legacyValue), legacy: legacyValue };
}

export const readLayananPage = cache(async () => {
  try {
    return (await readPublishedLayanan()).data;
  } catch (error) {
    if (process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD) throw error;
    console.warn("[layanan-cms] prerender memakai konten awal:", error.code ?? error.name);
    return withFormRevisions(initialLayanan());
  }
});

export async function readLayananSnapshot() {
  return snapshot(await readRows(prisma, true));
}

export async function readLayananPreview(revision) {
  const state = await readLayananSnapshot();
  if (!state.draftAt || state.revision !== revision) throw new LayananConflict("Draf sudah berubah. Buka ulang pratinjau dari CMS.");
  return withFormRevisions(state.value);
}

export async function writeLayanan(action, revision, input) {
  return prisma.$transaction(async (db) => {
    const rows = await readRows(db, true);
    const state = snapshot(rows);
    if (revision !== state.revision) throw new LayananConflict("Versi di server sudah berubah.");
    if (action === "discard") {
      await db.pageContent.deleteMany({ where: { section: DRAFT } });
      return snapshot({ ...rows, draft: null });
    }
    const publish = action === "publish";
    if (publish && !rows.draft) throw new LayananConflict("Simpan draf sebelum menerbitkan.");
    const value = validateLayanan(publish ? state.value : input, { publish, live: rows.live?.value ?? initialLayanan(rows.legacy) });
    const next = { value, revision: randomUUID(), at: new Date().toISOString() };
    const section = publish ? LIVE : DRAFT;
    const data = { data: JSON.stringify(next), isActive: false };
    await db.pageContent.upsert({ where: { section }, update: data, create: { section, ...data } });
    if (publish) await db.pageContent.deleteMany({ where: { section: DRAFT } });
    return snapshot(publish ? { ...rows, live: next, draft: null } : { ...rows, draft: next });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
