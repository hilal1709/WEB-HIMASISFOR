import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { noStore } from "@/lib/layanan-server";
import { MAX_WARTA_IMAGE, WARTA_MEDIA_PATH } from "@/lib/warta-config";

export const dynamic = "force-dynamic";
const fail = (status, error) => noStore({ success: false, error }, { status });

function imageType(bytes) {
  if (bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return "image/jpeg";
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

export async function POST(request) {
  if (!(await auth())?.user) return fail(401, "Masuk sebagai admin untuk mengunggah gambar.");
  if (Number(request.headers.get("content-length")) > MAX_WARTA_IMAGE + 8192) return fail(413, "Maksimal 4 MB.");
  try {
    const file = (await request.formData()).get("file");
    if (!file || typeof file === "string" || file.size === 0) return fail(422, "Pilih gambar.");
    if (file.size > MAX_WARTA_IMAGE) return fail(413, "Maksimal 4 MB.");
    const bytes = Buffer.from(await file.arrayBuffer());
    const type = imageType(bytes);
    if (!type) return fail(415, "Gunakan gambar JPG, PNG, atau WebP.");
    const media = await prisma.wartaMedia.create({ data: { type, bytes }, select: { id: true } });
    return noStore({ success: true, url: `${WARTA_MEDIA_PATH}${media.id}` }, { status: 201 });
  } catch (error) {
    console.error("[warta-media] upload", error);
    return fail(500, "Gambar gagal diunggah.");
  }
}
