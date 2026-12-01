import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { clientIp, noStore, rateLimit } from "@/lib/layanan-server";
import { collectRegistration, fileSelect } from "@/lib/bootcamp-cms/registrations";
import { SLUG } from "@/lib/beasiswa-cms/schema";
import { readOpenForm } from "@/lib/beasiswa-cms/server";

export const dynamic = "force-dynamic";
const clip = (value, max) => String(value ?? "").trim().slice(0, max);
const UUID = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const selection = { id: true, scholarshipName: true, scholarshipSlug: true };
const fail = (status, error) => noStore({ success: false, error }, { status });
const accepted = ({ id, scholarshipName }, status) => noStore({ success: true, data: { id, scholarshipName } }, { status });

export async function POST(request) {
  if (Number(request.headers.get("content-length")) > 4_500_000) return fail(413, "Ukuran kiriman melebihi batas.");
  const body = await request.formData().catch(() => null);
  if (!body || body.get("website")) return fail(400, "Format pendaftaran tidak valid.");
  const slug = body.get("scholarshipSlug");
  const revision = body.get("formRevision");
  const submissionKey = body.get("submissionKey");
  if (typeof slug !== "string" || !SLUG.test(slug)) return fail(400, "Program tidak valid.");
  if (typeof revision !== "string" || typeof submissionKey !== "string" || !UUID.test(submissionKey)) return fail(409, "Muat ulang halaman untuk memakai formulir terbaru.");

  const prior = async () => {
    const row = await prisma.scholarshipApplication.findUnique({ where: { submissionKey }, select: selection });
    return row?.scholarshipSlug === slug ? row : null;
  };
  try {
    const existing = await prior();
    if (existing) return accepted(existing, 200);
    if (!rateLimit(`scholarship-application:${clientIp(request)}`, { limit: 3 }).ok) return fail(429, "Terlalu banyak percobaan. Coba lagi beberapa menit.");
    const program = await readOpenForm(slug);
    if (!program) return fail(409, "Pendaftaran sudah ditutup atau berubah. Muat ulang halaman.");
    if (revision !== program.revision) return fail(409, program.form.changed);
    const { errors, answers, contact, uploads } = await collectRegistration(body, program.form);
    if (Object.keys(errors).length) return noStore({ success: false, errors }, { status: 422 });
    const { audience, ...contacts } = contact;
    const created = await prisma.$transaction(async (db) => {
      const current = await readOpenForm(slug, db);
      if (!current || current.revision !== revision) return null;
      return db.scholarshipApplication.create({
        data: {
          scholarshipSlug: slug, scholarshipName: current.name, submissionKey, formRevision: revision,
          applicantType: audience, ...contacts, answers: JSON.stringify(answers),
          files: { create: uploads.map((file) => ({ ...file, data: Buffer.from(file.data) })) },
        },
        select: selection,
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return created ? accepted(created, 201) : fail(409, program.form.changed);
  } catch (error) {
    if (["P2002", "P2034"].includes(error.code)) {
      const row = await prior().catch(() => null);
      return row ? accepted(row, 200) : fail(503, "Coba kirim kembali.");
    }
    console.error("[scholarship-application] create", error.code ?? error.name);
    return fail(500, "Pendaftaran gagal disimpan. Coba lagi.");
  }
}

export async function GET(request) {
  if (!(await auth())?.user) return fail(401, "Tidak berwenang.");
  const { searchParams } = new URL(request.url);
  const status = clip(searchParams.get("status"), 30);
  const program = clip(searchParams.get("program"), 160);
  const q = clip(searchParams.get("q"), 100);
  const cursor = Number(searchParams.get("cursor"));
  try {
    const base = {
      ...(program ? { scholarshipSlug: program } : {}),
      ...(q ? { OR: ["name", "email", "scholarshipName"].map((key) => ({ [key]: { contains: q, mode: "insensitive" } })) } : {}),
    };
    const where = { ...base, ...(status ? { status } : {}) };
    const [data, grouped, programs] = await Promise.all([
      prisma.scholarshipApplication.findMany({
        where: { ...where, ...(Number.isInteger(cursor) && cursor > 0 && cursor <= 2147483647 ? { id: { lt: cursor } } : {}) },
        orderBy: { id: "desc" }, take: 51, include: { files: fileSelect },
      }),
      prisma.scholarshipApplication.groupBy({ where: base, by: ["status"], _count: { _all: true } }),
      prisma.scholarshipApplication.findMany({
        distinct: ["scholarshipSlug"], orderBy: { id: "desc" }, select: { scholarshipSlug: true, scholarshipName: true },
      }),
    ]);
    return noStore({
      success: true,
      data: data.slice(0, 50).map(({ submissionKey, ...row }) => row),
      counts: Object.fromEntries(grouped.map((row) => [row.status, row._count._all])),
      programs, nextCursor: data.length > 50 ? data[49].id : null,
    });
  } catch (error) {
    console.error("[scholarship-application] list", error.code ?? error.name);
    return fail(500, "Gagal memuat pendaftar beasiswa.");
  }
}
