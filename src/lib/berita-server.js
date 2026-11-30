import "server-only";
import { revalidatePath } from "next/cache";
import { cache } from "react";
import { refreshSite } from "@/lib/realtime/server";
import prisma from "@/lib/prisma";
import { normalizeEvent, normalizePost, slugify } from "@/lib/berita-content";
import { categoryLabel, WARTA_LIVE, wartaConfig } from "@/lib/warta-config";

export const readWartaConfig = cache(async () => {
  const row = await prisma.pageContent.findUnique({ where: { section: WARTA_LIVE }, select: { data: true } });
  return wartaConfig(row?.data ? JSON.parse(row.data).value : undefined);
});

const publicPosts = (now = new Date()) => ({ status: "terbit", OR: [{ publishedAt: null }, { publishedAt: { lte: now } }] });
const publicEvents = { status: "terbit" };
const postOrder = [{ publishedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }, { id: "desc" }];

export function publicPost(row, config) {
  const post = normalizePost(row);
  return { ...post, categoryKey: post.category, category: categoryLabel(config, post.type, post.category), author: row.author || config.reader.byline };
}

export function publicEvent(row, config) {
  const event = normalizeEvent(row);
  return { ...event, categoryKey: event.category, category: categoryLabel(config, "agenda", event.category) };
}

export const getWarta = cache(async (configOverride) => {
  const [config, posts, events] = await Promise.all([
    configOverride ?? readWartaConfig(),
    prisma.post.findMany({ where: publicPosts(), orderBy: postOrder }),
    prisma.event.findMany({ where: publicEvents, orderBy: [{ startAt: "asc" }, { id: "asc" }] }),
  ]);
  return { config, posts: posts.map((row) => publicPost(row, config)), events: events.map((row) => publicEvent(row, config)) };
});

export const getPost = cache(async (slug) => {
  const [config, row] = await Promise.all([
    readWartaConfig(),
    prisma.post.findFirst({ where: { slug, ...publicPosts() } }),
  ]);
  if (!row) return null;
  const same = { ...publicPosts(), type: row.type, id: { not: row.id } };
  const matching = await prisma.post.findMany({ where: { ...same, category: row.category }, orderBy: postOrder, take: 3 });
  const others = matching.length < 3 ? await prisma.post.findMany({
    where: { ...same, category: { not: row.category } }, orderBy: postOrder, take: 3 - matching.length,
  }) : [];
  return { config, post: publicPost(row, config), related: [...matching, ...others].map((entry) => publicPost(entry, config)) };
});

export async function uniqueSlug(db, model, value, exceptId) {
  const base = slugify(value);
  let slug = base;
  for (let i = 2; i < 50; i++) {
    const hit = await db[model].findUnique({ where: { slug }, select: { id: true } });
    if (!hit || hit.id === exceptId) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export async function refreshWarta() {
  revalidatePath("/berita", "layout");
  revalidatePath("/berita/rss.xml");
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  await refreshSite(["/", "/berita", "/berita/*"]);
}
