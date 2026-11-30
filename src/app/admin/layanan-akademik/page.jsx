import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LayananWorkspace } from "@/components/layanan-cms/workspace";

export const metadata = { title: "CMS Layanan Akademik", robots: { index: false, follow: false } };

export default async function AdminLayananAkademikPage() {
  if (!(await auth())?.user) redirect("/admin/login");
  return <LayananWorkspace />;
}
