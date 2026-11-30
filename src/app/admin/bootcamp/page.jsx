import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { BootcampWorkspace } from "@/components/bootcamp-cms/workspace";

export const dynamic = "force-dynamic";
export const metadata = { title: "CMS Bootcamp & Course", robots: { index: false, follow: false } };

export default async function AdminBootcampPage() {
  if (!(await auth())?.user) redirect("/admin/login");
  const files = await readdir(join(process.cwd(), "public", "lottie")).catch(() => []);
  const assets = files.filter((file) => /^[\w-]+\.json$/.test(file)).sort().map((file) => [`/lottie/${file}`, file.slice(0, -5).replaceAll("-", " ")]);
  return <BootcampWorkspace assets={assets} />;
}
