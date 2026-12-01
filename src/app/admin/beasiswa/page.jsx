import { BeasiswaWorkspace } from "@/components/beasiswa-cms/workspace";

export const metadata = { title: "CMS Beasiswa", robots: { index: false, follow: false } };

export default async function AdminBeasiswaPage({ searchParams }) {
  const { tab, panel, program } = await searchParams;
  return <BeasiswaWorkspace initialTab={tab === "program" ? "program" : "halaman"} initialPanel={panel === "pendaftaran" ? "pendaftaran" : "informasi"} initialProgram={typeof program === "string" ? program : ""} />;
}
