import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { KontakWorkspace } from "@/components/kontak-cms/workspace";

export const metadata = { title: "Editor Kontak", robots: { index: false, follow: false } };

export default async function AdminKontak() {
  if (!(await auth())?.user) redirect("/admin/login");
  return <KontakWorkspace />;
}
