import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { noStore } from "@/lib/layanan-server";

export const dynamic = "force-dynamic";

export async function GET(_request, { params }) {
  if (!(await auth())?.user) return noStore({ error: "Tidak berwenang." }, { status: 401 });
  const { id, fileId } = await params;
  if (!/^\d{1,9}$/.test(id) || !/^\d{1,9}$/.test(fileId)) return noStore({ error: "ID tidak valid." }, { status: 400 });
  const file = await prisma.courseRegistrationFile.findFirst({
    where: { registrationId: Number(id), id: Number(fileId) },
    select: { name: true, data: true, mime: true },
  });
  if (!file) return noStore({ error: "Berkas tidak ditemukan." }, { status: 404 });
  return new Response(file.data, { headers: {
    "Cache-Control": "private, no-store",
    "Content-Type": file.mime,
    "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.name.toWellFormed()).replace(/[!'()*]/g, (char) => "%" + char.charCodeAt(0).toString(16))}`,
    "X-Content-Type-Options": "nosniff",
  } });
}
