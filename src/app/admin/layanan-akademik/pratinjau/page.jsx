import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LayananConflict, readLayananPreview } from "@/lib/layanan-cms/server";
import { LayananPageView } from "@/components/layanan/layanan-page-view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pratinjau Layanan Akademik", robots: { index: false, follow: false } };

export default async function PreviewLayananPage({ searchParams }) {
  if (!(await auth())?.user) redirect("/admin/login");
  const { revisi } = await searchParams;
  try {
    return <LayananPageView data={await readLayananPreview(revisi)} preview />;
  } catch (error) {
    if (!(error instanceof LayananConflict)) console.error("[layanan-cms] preview", error);
    return <main className="grid min-h-dvh place-content-center bg-cream p-6 text-center text-navy">
      {error instanceof LayananConflict ? error.message : "Pratinjau gagal dimuat. Coba buka kembali dari CMS."}
    </main>;
  }
}
