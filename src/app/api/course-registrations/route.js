import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { clientIp, noStore, rateLimit } from "@/lib/layanan-server";
import { collectRegistration, fileSelect, filtersFor, registrationCsvRows } from "@/lib/bootcamp-cms/registrations";
import { readRegistration } from "@/lib/bootcamp-cms/server";

export const dynamic = "force-dynamic";
const fail = (status, error) => noStore({ success: false, error }, { status });
const selection = { id: true, courseTitle: true, programType: true, courseSlug: true };
const validRequestKey = (key) => typeof key === "string" && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(key);

export async function POST(request) {
  if (!rateLimit(`course-registration:${clientIp(request)}`, { limit: 12 }).ok) return fail(429, "Terlalu banyak percobaan. Coba lagi beberapa menit.");
  const body = await request.formData().catch(() => null);
  if (!body || body.get("website")) return fail(400, "Format pendaftaran tidak valid. Muat ulang halaman formulir.");
  const kind = body.get("programType");
  const slug = body.get("programSlug");
  const revision = body.get("formRevision");
  const submissionKey = body.get("submissionKey");
  if (typeof slug !== "string" || !["bootcamp", "course"].includes(kind) || !validRequestKey(submissionKey)) return fail(400, "Program atau sesi pengiriman tidak valid.");
  const prior = async () => {
    const row = await prisma.courseRegistration.findUnique({ where: { submissionKey }, select: selection });
    return row?.programType === kind && row.courseSlug === slug ? row : null;
  };
  const success = ({ id, courseTitle }, status) => noStore({ success: true, data: { id, courseTitle } }, { status });
  try {
    const existing = await prior();
    if (existing) return success(existing, 200);
    const program = await readRegistration(kind, slug);
    if (!program || program.mode !== "form" || revision !== program.revision) return fail(409, program?.form?.changed || "Pendaftaran sudah berubah. Muat ulang halaman.");
    const { errors, answers, contact, uploads } = await collectRegistration(body, program.form);
    if (Object.keys(errors).length) return noStore({ success: false, errors }, { status: 422 });
    const result = await prisma.$transaction(async (db) => {
      const current = await readRegistration(kind, slug, db);
      if (current?.mode !== "form" || current.revision !== revision) return null;
      return db.courseRegistration.create({
        data: {
          courseSlug: slug, courseTitle: current.title, programType: kind, submissionKey, formRevision: revision,
          ...contact, answers: JSON.stringify(answers), files: { create: uploads },
        },
        select: selection,
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return result ? success(result, 201) : fail(409, program.form.changed);
  } catch (error) {
    if (["P2002", "P2034"].includes(error?.code)) {
      const result = await prior().catch(() => null);
      return result ? success(result, 200) : fail(503, "Pengiriman bersamaan terdeteksi. Coba kirim kembali.");
    }
    console.error("[course-registration] create", error?.code || error?.name);
    return fail(500, "Pendaftaran gagal disimpan. Coba lagi.");
  }
}

const withoutToken = ({ submissionKey, ...entry }) => entry;
const header = "ID,Jenis,Program,Masuk,Status,Nama,Email,Telepon,NIM,Kategori,Pertanyaan,Jawaban\r\n";

async function exportCsv(where) {
  let cursor;
  const encoder = new TextEncoder();
  const query = () => prisma.courseRegistration.findMany({
    where, orderBy: { id: "asc" }, take: 100, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}), include: { files: fileSelect },
  });
  let batch = await query();
  const stream = new ReadableStream({
    start(controller) { controller.enqueue(encoder.encode("\uFEFF" + header)); },
    async pull(controller) {
      if (!batch.length) {
        controller.close();
        return;
      }
      controller.enqueue(encoder.encode(batch.map(registrationCsvRows).join("")));
      cursor = batch.at(-1).id;
      batch = await query();
    },
  });
  return new Response(stream, { headers: { "Cache-Control": "no-store", "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="pendaftar-bootcamp-course.csv"' } });
}

export async function GET(request) {
  if (!(await auth())?.user) return fail(401, "Tidak berwenang.");
  const { searchParams } = new URL(request.url);
  const { base, where } = filtersFor(searchParams);
  const cursor = Number(searchParams.get("cursor")) || 0;
  try {
    if (searchParams.get("format") === "csv") return await exportCsv(where);
    const [data, grouped, programs] = await Promise.all([
      prisma.courseRegistration.findMany({ where: { ...where, ...(cursor > 0 ? { id: { lt: cursor } } : {}) }, orderBy: { id: "desc" }, take: 51, include: { files: fileSelect } }),
      prisma.courseRegistration.groupBy({ where: base, by: ["status"], _count: { _all: true } }),
      prisma.courseRegistration.findMany({ orderBy: { id: "desc" }, distinct: ["programType", "courseSlug"], select: { programType: true, courseSlug: true, courseTitle: true } }),
    ]);
    return noStore({
      success: true, data: data.slice(0, 50).map(withoutToken), nextCursor: data.length > 50 ? data[49].id : null, programs,
      counts: Object.fromEntries(grouped.map((row) => [row.status, row._count._all])),
    });
  } catch (error) {
    console.error("[course-registration] list", error?.code || error?.name);
    return fail(500, "Gagal memuat pendaftar.");
  }
}
