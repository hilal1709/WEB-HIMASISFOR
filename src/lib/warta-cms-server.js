import "server-only";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { uniqueSlug } from "@/lib/berita-server";
import { authorInfo } from "@/lib/berita-content";
import { parseMarkdown } from "@/lib/markdown";
import { WARTA_DRAFT, WARTA_LIVE, WARTA_SECTIONS, wartaConfig, wartaConfigErrors, wartaMediaId } from "@/lib/warta-config";
import { WARTA_KINDS, wartaItem, wartaItemErrors, wartaModel } from "@/lib/warta-items";

export class WartaProblem extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

const conflict = () => new WartaProblem(409, "Versi di server berubah. Salin isian yang perlu disimpan, lalu muat ulang.");
const missing = () => new WartaProblem(404, "Konten tidak ditemukan.");
const fieldsOrThrow = (fields) => {
  if (Object.keys(fields).length) throw new WartaProblem(422, "Periksa isian yang ditandai.", fields);
};

async function pageSnapshot(db) {
  const rows = await db.pageContent.findMany({ where: { section: { in: WARTA_SECTIONS } } });
  const read = (section) => {
    const row = rows.find((entry) => entry.section === section);
    return row?.data ? JSON.parse(row.data) : null;
  };
  const published = read(WARTA_LIVE);
  const draft = read(WARTA_DRAFT);
  return {
    value: wartaConfig(draft?.value ?? published?.value),
    revision: draft?.revision ?? published?.revision ?? "awal",
    draftAt: draft?.at ?? null, publishedAt: published?.at ?? null,
  };
}

const statusOf = (live) => {
  if (live?.status !== "terbit") return "draf";
  return live.publishedAt > new Date() ? "terjadwal" : "terbit";
};

function itemSnapshot(kind, live, draft) {
  if (!live && !draft) return { kind, key: "", value: wartaItem(kind), revision: "baru", status: "draf", draftAt: null, publishedSlug: "" };
  const key = live ? String(live.id) : draft.id;
  const liveRevision = live?.updatedAt.toISOString() ?? "";
  const oldAuthor = !live?.editorial && authorInfo(live?.author);
  const value = draft?.value ?? wartaItem(kind, {
    ...live,
    publishedAt: live?.publishedAt?.toISOString(),
    startAt: live?.startAt?.toISOString(),
    endAt: live?.endAt?.toISOString(),
    editorial: live?.editorial ?? (oldAuthor ? { authorPhoto: oldAuthor.photo, authorLink: `/dosen#dosen-${oldAuthor.slug}` } : {}),
  });
  return {
    kind, key, liveId: live?.id ?? null, value, revision: `${draft?.revision ?? ""}:${liveRevision}`,
    status: statusOf(live), draftAt: draft?.updatedAt.toISOString() ?? null,
    publishedSlug: live?.status === "terbit" ? live.slug : "",
  };
}

async function findItem(db, kind, key) {
  if (!WARTA_KINDS.includes(kind)) throw missing();
  if (!key) return { live: null, draft: null };
  if (/^\d{1,10}$/.test(key) && Number(key) <= 2147483647) {
    const id = Number(key);
    const live = await db[wartaModel(kind)].findUnique({ where: { id } });
    if (!live || (kind !== "agenda" && live.type !== kind)) throw missing();
    const draft = await db.wartaDraft.findUnique({ where: { kind_itemId: { kind, itemId: id } } });
    return { live, draft };
  }
  const draft = await db.wartaDraft.findFirst({ where: { id: key, kind, itemId: null } });
  if (!draft) throw missing();
  return { live: null, draft };
}

export async function wartaSnapshot(kind, key) {
  if (kind === "halaman") return pageSnapshot(prisma);
  const { live, draft } = await findItem(prisma, kind, key);
  return itemSnapshot(kind, live, draft);
}

export async function wartaInventory() {
  const common = { id: true, title: true, slug: true, category: true, cover: true, status: true, updatedAt: true };
  const [page, posts, events, drafts] = await Promise.all([
    pageSnapshot(prisma),
    prisma.post.findMany({ select: { ...common, type: true, publishedAt: true } }),
    prisma.event.findMany({ select: { ...common, startAt: true } }),
    prisma.wartaDraft.findMany(),
  ]);
  const revisions = new Map(drafts.filter((row) => row.itemId).map((row) => [`${row.kind}:${row.itemId}`, row]));
  const rows = [...posts.map((row) => ({ ...row, kind: row.type })), ...events.map((row) => ({ ...row, kind: "agenda" }))].map((row) => {
    const draft = revisions.get(`${row.kind}:${row.id}`);
    return {
      key: String(row.id), kind: row.kind, status: statusOf(row),
      title: draft?.value.title || row.title, category: draft?.value.category || row.category,
      cover: draft?.value.cover ?? row.cover, publishedTitle: row.title, publishedSlug: row.slug,
      draftAt: draft?.updatedAt ?? null, updatedAt: draft?.updatedAt ?? row.updatedAt,
      date: row.publishedAt ?? row.startAt ?? null,
    };
  });
  for (const draft of drafts.filter((entry) => !entry.itemId)) {
    rows.push({
      key: draft.id, kind: draft.kind, status: "draf", title: draft.value.title,
      category: draft.value.category, cover: draft.value.cover,
      draftAt: draft.updatedAt, updatedAt: draft.updatedAt, date: draft.value.publishedAt || draft.value.startAt || null,
    });
  }
  return { page, rows: rows.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)) };
}

async function syncMedia(db, owner, urls, visibleAt) {
  const ids = [...new Set(urls.map(wartaMediaId).filter(Boolean))];
  if (ids.length && await db.wartaMedia.count({ where: { id: { in: ids } } }) !== ids.length) {
    throw new WartaProblem(422, "Salah satu gambar sudah tidak tersedia. Unggah ulang gambar tersebut.");
  }
  await db.wartaMediaUse.deleteMany({ where: { owner } });
  if (ids.length) await db.wartaMediaUse.createMany({ data: ids.map((mediaId) => ({ owner, mediaId, visibleAt })) });
}

async function replacePage(db, section, value) {
  const record = { value, revision: randomUUID(), at: new Date().toISOString() };
  const data = { data: JSON.stringify(record), isActive: false };
  await db.pageContent.upsert({ where: { section }, create: { section, ...data }, update: data });
}

async function editPage(db, action, revision, input) {
  const state = await pageSnapshot(db);
  if (state.revision !== revision) throw conflict();
  if (action === "save") {
    const { banner, closing } = wartaConfigErrors(input);
    const seo = input.seo?.image && !wartaConfig(input).seo.image ? "Alamat gambar berbagi tidak valid." : "";
    fieldsOrThrow({ ...(banner && { banner }), ...(closing && { closing }), ...(seo && { seo }) });
    await replacePage(db, WARTA_DRAFT, wartaConfig(input));
  }
  else if (action === "discard") await db.pageContent.deleteMany({ where: { section: WARTA_DRAFT } });
  else if (action === "publish" && state.draftAt) {
    fieldsOrThrow(wartaConfigErrors(state.value));
    await syncMedia(db, "halaman", [state.value.seo.image], new Date());
    await replacePage(db, WARTA_LIVE, state.value);
    await db.pageContent.delete({ where: { section: WARTA_DRAFT } });
  } else throw new WartaProblem(422, "Simpan draf halaman terlebih dahulu.");
  return pageSnapshot(db);
}

async function editItem(db, kind, key, action, revision, raw) {
  const { live, draft } = await findItem(db, kind, key);
  const state = itemSnapshot(kind, live, draft);
  if (state.revision !== revision) throw conflict();
  const model = wartaModel(kind);
  const owner = (id) => `${model}:${id}`;

  if (action === "save") {
    const value = wartaItem(kind, raw);
    fieldsOrThrow(wartaItemErrors(kind, raw, value, false));
    const data = { value, revision: randomUUID() };
    const saved = draft
      ? await db.wartaDraft.update({ where: { id: draft.id }, data })
      : await db.wartaDraft.create({ data: { ...data, kind, itemId: live?.id } });
    return itemSnapshot(kind, live, saved);
  }
  if (action === "discard" && draft) {
    await db.wartaDraft.delete({ where: { id: draft.id } });
    return itemSnapshot(kind, live, null);
  }
  if (action === "delete" && (draft || live)) {
    if (live) {
      await syncMedia(db, owner(live.id), [], new Date());
      await db[model].delete({ where: { id: live.id } });
    }
    if (draft) await db.wartaDraft.delete({ where: { id: draft.id } });
    return null;
  }
  if (action === "unpublish" && live?.status === "terbit") {
    const row = await db[model].update({ where: { id: live.id }, data: { status: "draf" } });
    await syncMedia(db, owner(live.id), [], new Date());
    return itemSnapshot(kind, row, draft);
  }
  if (action !== "publish" || !draft) throw new WartaProblem(422, "Simpan draf konten terlebih dahulu.");
  const value = wartaItem(kind, draft.value);
  fieldsOrThrow(wartaItemErrors(kind, draft.value, value, true));
  const slug = await uniqueSlug(db, model, value.slug || value.title, live?.id);
  if (!slug) throw new WartaProblem(422, "Isi slug dengan huruf atau angka.", { slug: "Slug tidak valid." });
  const dates = kind === "agenda"
    ? { startAt: new Date(value.startAt), endAt: value.endAt ? new Date(value.endAt) : null }
    : { publishedAt: value.publishedAt ? new Date(value.publishedAt) : new Date(), type: kind };
  const data = { ...value, ...dates, slug, status: "terbit" };
  const row = live
    ? await db[model].update({ where: { id: live.id }, data })
    : await db[model].create({ data });
  const images = parseMarkdown(value.content).filter((block) => block.type === "img").map(({ src }) => src);
  await syncMedia(db, owner(row.id), [value.cover, value.editorial.authorPhoto, ...images], dates.publishedAt ?? new Date());
  await db.wartaDraft.delete({ where: { id: draft.id } });
  return itemSnapshot(kind, row, null);
}

export function writeWarta({ kind, key, action, revision, value }) {
  return prisma.$transaction(
    (db) => kind === "halaman" ? editPage(db, action, revision, value) : editItem(db, kind, key, action, revision, value),
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function readWartaPreview(kind, key, revision) {
  const snapshot = await wartaSnapshot(kind, key);
  if (snapshot.revision !== revision || !snapshot.draftAt) throw conflict();
  return snapshot.value;
}
