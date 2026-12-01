import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { BeasiswaPageView } from "@/components/beasiswa/beasiswa-page-view";
import { BeasiswaConflict, readBeasiswaPreview } from "@/lib/beasiswa-cms/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pratinjau Beasiswa", robots: { index: false, follow: false } };

export default async function BeasiswaPreviewPage({ searchParams }) {
  if (!(await auth())?.user) redirect("/admin/login");
  const { revisi } = await searchParams;
  try {
    return <BeasiswaPageView data={await readBeasiswaPreview(revisi)} preview />;
  } catch (error) {
    if (!(error instanceof BeasiswaConflict)) console.error("[beasiswa-cms] preview", error.code ?? error.name);
    return <main className="grid min-h-dvh place-content-center bg-cream p-6 text-center text-navy">
      {error instanceof BeasiswaConflict ? error.message : "Pratinjau gagal dimuat. Buka kembali dari CMS."}
    </main>;
  }
}
