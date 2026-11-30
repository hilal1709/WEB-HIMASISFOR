import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { broadcast } from "@/lib/realtime/server";
import { fillLayanan, LAYANAN_COPY } from "@/lib/layanan-cms/copy";
import { readPublishedLayanan } from "@/lib/layanan-cms/server";
import { validateLayananSubmission } from "@/lib/layanan-cms/submission";
import { clientIp, makeCode, NEEDS_ACTION, noStore, normalizeCode, rateLimit, requestSnapshot } from "@/lib/layanan-server";

export const dynamic = "force-dynamic";

/** Pengajuan divalidasi dan disimpan terhadap versi katalog yang sama. */
export async function POST(request) {
  const messages = LAYANAN_COPY.validasi;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return noStore({ success: false, error: messages.format, errorKey: "format" }, { status: 400 });
  }
  if (body.website) return noStore({ success: true, code: "LA-0000-0000" }, { status: 201 });

  const limit = rateLimit("ajukan:" + clientIp(request), { limit: 5, windowMs: 10 * 60 * 1000 });
  if (!limit.ok) {
    return noStore(
      { success: false, error: messages.terlaluBanyakPengajuan, errorKey: "terlaluBanyakPengajuan" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const result = await prisma.$transaction(async (db) => {
          const { data } = await readPublishedLayanan(db);
          const service = data.services.find((item) => item.key === body.serviceKey);
          if (body.formRevision != null && body.formRevision !== service?.formRevision) {
            return { status: 409, error: data.copy.formulir.perluTinjau };
          }
          const { errors, value } = validateLayananSubmission(body, service, data.copy, { confirm: body.formRevision != null });
          if (Object.keys(errors).length) return { status: 422, error: data.copy.validasi.periksa, errors };

          const resubmitOf = typeof body.resubmitOf === "string" ? normalizeCode(body.resubmitOf.slice(0, 22)) : "";
          if (resubmitOf) {
            const previous = await db.serviceRequest.findUnique({ where: { code: resubmitOf }, select: { nim: true, serviceKey: true, status: true } });
            if (!previous || previous.nim !== value.nim || previous.serviceKey !== service.key || !NEEDS_ACTION.includes(previous.status)) {
              return { status: 422, error: data.copy.validasi.tidakDitemukan };
            }
          }

          const now = new Date();
          const snapshot = requestSnapshot(service, now, data.hours);
          const created = await db.serviceRequest.create({
            data: {
              ...value,
              code: makeCode(now),
              createdAt: now,
              fields: JSON.stringify(value.fields),
              serviceSnapshot: snapshot,
              events: { create: { status: "diterima", note: resubmitOf ? fillLayanan(data.copy.formulir.pengajuanUlangDari, { kode: resubmitOf }) : null } },
            },
            select: { code: true },
          });
          return { status: 201, code: created.code, title: service.title, estimate: snapshot.estimate };
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
        if (result.status !== 201) {
          return noStore({ success: false, error: result.error, errors: result.errors }, { status: result.status });
        }
        await broadcast("private-admin", "layanan:new", { code: result.code, service: result.title });
        return noStore({ success: true, code: result.code, estimate: result.estimate }, { status: 201 });
      } catch (error) {
        if (attempt === 3 || !["P2002", "P2034"].includes(error.code)) throw error;
      }
    }
  } catch (error) {
    console.error("[layanan] gagal menyimpan pengajuan", error);
    return noStore({ success: false, error: messages.gangguan, errorKey: "gangguan" }, { status: 500 });
  }
}
