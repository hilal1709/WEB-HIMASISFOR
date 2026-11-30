import { readLayananPage } from "@/lib/layanan-cms/server";
import { LayananPageView } from "@/components/layanan/layanan-page-view";

export const revalidate = 300;

export async function generateMetadata() {
  const { copy } = await readLayananPage();
  return {
    title: copy.halaman.judulSEO,
    description: copy.halaman.deskripsiSEO,
    alternates: { canonical: "/layanan-akademik" },
  };
}

export default async function LayananAkademikPage() {
  return <LayananPageView data={await readLayananPage()} />;
}
