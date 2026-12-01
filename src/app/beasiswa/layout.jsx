import { BeasiswaLoadingCopy } from "@/components/beasiswa/coin-loader";
import { readBeasiswaPage } from "@/lib/beasiswa-cms/server";

export default async function BeasiswaLayout({ children }) {
  const { copy } = await readBeasiswaPage();
  return <BeasiswaLoadingCopy label={copy.halaman.loading}>{children}</BeasiswaLoadingCopy>;
}
