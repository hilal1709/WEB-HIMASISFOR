import { readPublishedKontak } from "@/lib/kontak-cms/server";
import { KontakPage } from "@/components/kontak/kontak-page";

export const revalidate = 300;

export async function generateMetadata() {
  const seo = (await readPublishedKontak()).copy.seo;
  return { ...seo, alternates: { canonical: "/kontak" }, openGraph: { ...seo, url: "/kontak", locale: "id_ID", type: "website" } };
}

export default async function Page() {
  return <KontakPage data={await readPublishedKontak()} />;
}
