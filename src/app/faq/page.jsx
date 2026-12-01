import { FaqPageView } from "@/components/faq/faq-page-view";
import { readFaqDesks, readPublishedFaq } from "@/lib/faq-cms/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(_props, parent) {
  const alternates = { canonical: "/faq" };
  try {
    const { copy: { seo } } = await readPublishedFaq();
    return { ...seo, alternates, openGraph: { ...(await parent).openGraph, ...seo } };
  } catch {
    return { alternates };
  }
}

export default async function FaqPage() {
  const [data, desks] = await Promise.all([readPublishedFaq(), readFaqDesks()]);
  return <FaqPageView data={{ ...data, desks }} />;
}
