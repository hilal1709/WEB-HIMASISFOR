import { readBootcampPage } from "@/lib/bootcamp-cms/server";
import { BootcampShell } from "@/components/bootcamp/bootcamp-shell";

export const revalidate = 300;

export async function generateMetadata() {
  const { metadata } = await readBootcampPage();
  return {
    title: metadata.title,
    description: metadata.description,
    alternates: { canonical: "/bootcamp" },
    ...(metadata.image && { openGraph: { title: metadata.title, description: metadata.description, images: [metadata.image] } }),
  };
}

export default async function BootcampPage() {
  return <BootcampShell data={await readBootcampPage()} />;
}
