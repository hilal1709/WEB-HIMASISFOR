import { notFound } from "next/navigation";
import { getPost, readWartaConfig } from "@/lib/berita-server";
import { parseMarkdown, plain, tocOf } from "@/lib/markdown";
import { WartaReaderPage } from "@/components/berita/warta-page";
import { safeWartaImage } from "@/lib/warta-config";

export const dynamic = "force-dynamic";

const BASE = "https://sisfor.uisi.ac.id";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const data = await getPost(slug);
  if (!data) return { title: (await readWartaConfig()).seo.missing, robots: { index: false } };
  const { post, config } = data;
  const title = post.seoTitle || `${post.title} — ${config.masthead.title} ${config.masthead.accent}`.trim();
  const description = post.seoDescription || post.excerpt || plain(post.content).slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/berita/${post.slug}` },
    openGraph: { type: "article", title, description, publishedTime: post.publishedAt, images: safeWartaImage(post.cover) ? [post.cover] : undefined },
  };
}

export default async function BacaPage({ params }) {
  const { slug } = await params;
  const data = await getPost(slug);
  if (!data) notFound();
  const { config, post, related } = data;
  const toc = tocOf(parseMarkdown(post.content));
  const structuredData = {
    "@context": "https://schema.org",
    "@type": post.type === "artikel" ? "Article" : "NewsArticle",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    image: safeWartaImage(post.cover) ? [new URL(post.cover, BASE).href] : undefined,
    author: { "@type": post.authorLink ? "Person" : "Organization", name: post.author },
    publisher: { "@type": "Organization", name: config.seo.publisher },
    mainEntityOfPage: `${BASE}/berita/${post.slug}`,
  };
  return <WartaReaderPage config={config} post={post} related={related} toc={toc} structuredData={structuredData} />;
}
