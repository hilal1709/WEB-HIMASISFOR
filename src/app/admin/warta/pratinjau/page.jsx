import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getWarta, publicEvent, publicPost, readWartaConfig } from "@/lib/berita-server";
import { parseMarkdown, tocOf } from "@/lib/markdown";
import { readWartaPreview, WartaProblem } from "@/lib/warta-cms-server";
import { WartaPage, WartaReaderPage } from "@/components/berita/warta-page";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pratinjau Warta", robots: { index: false, follow: false } };

export default async function PreviewWartaPage({ searchParams }) {
  if (!(await auth())?.user) redirect("/admin/login");
  const { kind, key, revision } = await searchParams;
  try {
    const value = await readWartaPreview(kind, key, revision);
    if (kind === "halaman") return <WartaPage data={await getWarta(value)} preview />;
    const config = await readWartaConfig();
    const slug = value.slug || "pratinjau";
    const title = value.title || "Tanpa judul";
    if (kind === "agenda") {
      const data = await getWarta(config);
      const event = publicEvent({ ...value, slug, title, startAt: value.startAt || new Date().toISOString() }, config);
      return <WartaPage data={{ ...data, events: [event, ...data.events.filter((entry) => entry.slug !== slug && String(entry.id) !== key)] }}
        initialEvent={slug} preview />;
    }
    const post = publicPost({ ...value, slug, title, type: kind, publishedAt: value.publishedAt || new Date().toISOString() }, config);
    return <WartaReaderPage config={config} post={post} related={[]} toc={tocOf(parseMarkdown(post.content))} />;
  } catch (error) {
    if (!(error instanceof WartaProblem)) console.error("[warta] preview", error);
    return <main className="grid min-h-dvh place-content-center bg-cream p-6 text-center text-navy">
      {error instanceof WartaProblem ? "Versi pratinjau berubah. Buka ulang dari Ruang Redaksi." : "Pratinjau gagal dimuat."}
    </main>;
  }
}
