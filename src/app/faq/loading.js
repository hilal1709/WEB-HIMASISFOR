import { Suspense } from "react";
import { CatalogLoader } from "@/components/faq/catalog-loader";
import { readPublishedFaq } from "@/lib/faq-cms/server";

async function LoaderLabel() {
  try {
    const { copy } = await readPublishedFaq();
    return copy.loading.route;
  } catch {
    return null;
  }
}

export default function Loading() {
  return <CatalogLoader><Suspense fallback={null}><LoaderLabel /></Suspense></CatalogLoader>;
}
