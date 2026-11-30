import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { BootcampConflict, readBootcampDraftProgram, readBootcampPreview } from "@/lib/bootcamp-cms/server";
import { BootcampShell } from "@/components/bootcamp/bootcamp-shell";
import { RegistrationPage } from "@/components/bootcamp/registration-page";
import { safeLink } from "@/lib/bootcamp-cms/form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pratinjau Bootcamp & Course", robots: { index: false, follow: false } };

export default async function PreviewBootcampPage({ searchParams }) {
  if (!(await auth())?.user) redirect("/admin/login");
  const { revisi, jenis, program } = await searchParams;
  try {
    if (jenis && program) {
      const data = await readBootcampDraftProgram(revisi, jenis, program);
      return <RegistrationPage program={{ ...data, href: safeLink(data.href, true) }} kind={jenis} slug={program}
        backHref={`/admin/bootcamp/pratinjau?revisi=${encodeURIComponent(revisi)}#${jenis}-${encodeURIComponent(program)}`} preview />;
    }
    return <BootcampShell data={await readBootcampPreview(revisi)} preview={revisi} />;
  } catch (error) {
    if (!(error instanceof BootcampConflict)) console.error("[bootcamp-cms] preview", error);
    return <main className="grid min-h-dvh place-content-center bg-cream p-6 text-center text-navy">
      {error instanceof BootcampConflict ? error.message : "Pratinjau gagal dimuat."}
    </main>;
  }
}
