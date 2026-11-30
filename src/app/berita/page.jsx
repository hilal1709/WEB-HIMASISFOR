import { getWarta, readWartaConfig } from "@/lib/berita-server";
import { WartaPage } from "@/components/berita/warta-page";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { seo } = await readWartaConfig();
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: "/berita", types: { "application/rss+xml": "/berita/rss.xml" } },
    openGraph: { title: seo.title, description: seo.description, images: seo.image ? [seo.image] : undefined },
  };
}

export default async function BeritaPage() {
  return <WartaPage data={await getWarta()} />;
}
