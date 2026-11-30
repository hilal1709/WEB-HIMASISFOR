import { notFound } from "next/navigation";
import { RegistrationPage } from "@/components/bootcamp/registration-page";
import { safeLink } from "@/lib/bootcamp-cms/form";
import { readRegistration } from "@/lib/bootcamp-cms/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pendaftaran Bootcamp & Course", robots: { index: false, follow: false } };

export default async function ProgramRegistrationRoute({ params }) {
  const { jenis, slug } = await params;
  const program = await readRegistration(jenis, slug);
  if (!program) notFound();
  const backHref = `/bootcamp#${jenis}-${encodeURIComponent(slug)}`;
  const form = program.mode === "form" ? program.form : { ...program.form, sections: [] };
  return <RegistrationPage program={{ ...program, href: safeLink(program.href, true), form }} kind={jenis} slug={slug} backHref={backHref} />;
}
