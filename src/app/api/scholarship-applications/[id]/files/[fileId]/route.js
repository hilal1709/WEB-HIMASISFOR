import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { noStore } from "@/lib/layanan-server";

export const dynamic = "force-dynamic";

export async function GET(_request, { params }) {
  if (!(await auth())?.user) return noStore({ error: "Tidak berwenang." }, { status: 401 });
  const { id, fileId } = await params;
  if (!/^\d{1,9}$/.test(id) || !/^\d{1,9}$/.test(fileId)) return noStore({ error: "ID tidak valid." }, { status: 400 });
  try {
    const file = await prisma.scholarshipApplicationFile.findFirst({
      where: { applicationId: Number(id), id: Number(fileId) },
      select: { name: true, mime: true, data: true },
    });
    if (!file) return noStore({ error: "Berkas tidak ditemukan." }, { status: 404 });
    const filename = encodeURIComponent(file.name.toWellFormed()).replace(/[!'()*]/g, (char) => "%" + char.charCodeAt(0).toString(16));
    return new Response(file.data, { headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": file.mime,
      "Content-Disposition": `attachment; filename*=UTF-8''${filename}`,
      "X-Content-Type-Options": "nosniff",
    } });
  } catch (error) {
    console.error("[scholarship-application] file", error.code ?? error.name);
    return noStore({ error: "Berkas belum bisa dibuka." }, { status: 500 });
  }
}
