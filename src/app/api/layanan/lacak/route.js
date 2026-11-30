import prisma from "@/lib/prisma";
import { LAYANAN_COPY } from "@/lib/layanan-cms/copy";
import { readPublishedLayanan } from "@/lib/layanan-cms/server";
import { clientIp, noStore, normalizeCode, normalizeNim, publicView, rateLimit } from "@/lib/layanan-server";

export const dynamic = "force-dynamic";
const fail = (status, errorKey) => noStore({ success: false, error: LAYANAN_COPY.validasi[errorKey], errorKey }, { status });

/** Lacak pengajuan dengan kode + NIM (POST agar NIM tidak masuk URL). */
export async function POST(request) {
  const limit = rateLimit("lacak:" + clientIp(request), { limit: 30, windowMs: 10 * 60 * 1000 });
  if (!limit.ok) return fail(429, "terlaluBanyakPelacakan");

  const body = await request.json().catch(() => null);
  const code = normalizeCode(body?.code);
  const nim = normalizeNim(body?.nim);
  if (!/^LA-\d{4}-[A-Z0-9]{4}$/.test(code) || nim.length < 8 || nim.length > 12) return fail(400, "dataPelacakan");

  try {
    const req = await prisma.serviceRequest.findUnique({ where: { code }, include: { events: { orderBy: { createdAt: "asc" } } } });
    if (!req || req.nim !== nim) return fail(404, "tidakDitemukan");
    const { legacy } = await readPublishedLayanan();
    return noStore({ success: true, data: publicView(req, legacy) });
  } catch (error) {
    console.error("[layanan] gagal melacak", error);
    return fail(500, "gangguan");
  }
}
