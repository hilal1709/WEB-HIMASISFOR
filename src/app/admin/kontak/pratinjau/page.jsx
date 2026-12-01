import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { KontakPage } from "@/components/kontak/kontak-page";
import { KontakConflict, readKontakPreview } from "@/lib/kontak-cms/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pratinjau Kontak", robots: { index: false, follow: false } };

export default async function PreviewKontak({ searchParams }) {
  if (!(await auth())?.user) redirect("/admin/login");
  const { revisi } = await searchParams;
  try {
    const data = await readKontakPreview(revisi);
    return (
      <>
        <div className="flex items-center justify-between gap-4 bg-navy px-5 py-2.5 text-sm text-white">
          <span>Pratinjau privat · Aksi kontak disimulasikan</span>
          <Link href="/admin/kontak" className="shrink-0 font-semibold text-gold-soft underline underline-offset-4">Editor Kontak</Link>
        </div>
        <KontakPage data={data} preview />
      </>
    );
  } catch (error) {
    if (!(error instanceof KontakConflict)) console.error("[kontak-cms] preview", error.code ?? error.name);
    return <main className="grid min-h-dvh place-content-center gap-4 bg-cream p-6 text-center text-navy">
      <p>{error instanceof KontakConflict ? error.message : "Pratinjau gagal dimuat. Buka kembali dari editor."}</p>
      <Link href="/admin/kontak" className="font-semibold text-maroon underline underline-offset-4">Kembali ke Editor Kontak</Link>
    </main>;
  }
}
