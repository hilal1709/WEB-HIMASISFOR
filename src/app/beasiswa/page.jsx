import { readBeasiswaPage } from "@/lib/beasiswa-cms/server";
import { BeasiswaPageView } from "@/components/beasiswa/beasiswa-page-view";

export const revalidate = 300;

export async function generateMetadata() {
  const { copy: { halaman: { title, description } } } = await readBeasiswaPage();
  return { title, description };
}

export default async function BeasiswaPage() {
  return <BeasiswaPageView data={await readBeasiswaPage()} />;
}
