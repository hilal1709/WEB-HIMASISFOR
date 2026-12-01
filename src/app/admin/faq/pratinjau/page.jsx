import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { FaqPageView } from "@/components/faq/faq-page-view";
import { FaqConflict, readFaqDesks, readFaqPreview } from "@/lib/faq-cms/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pratinjau FAQ", robots: { index: false, follow: false } };

export default async function FaqPreview({ searchParams }) {
  if (!(await auth())?.user) redirect("/admin/login");
  const { revisi } = await searchParams;
  try {
    const [data, desks] = await Promise.all([readFaqPreview(revisi), readFaqDesks()]);
    return <FaqPageView data={{ ...data, desks }} preview />;
  } catch (error) {
    if (!(error instanceof FaqConflict)) console.error("[faq-cms] preview", error.code ?? error.name);
    return <main className="grid min-h-dvh place-content-center bg-cream p-6 text-center text-navy">
      {error instanceof FaqConflict ? error.message : "Pratinjau gagal dimuat. Buka kembali dari CMS."}
    </main>;
  }
}
