import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { noStore } from "@/lib/layanan-server";
import { refreshSite } from "@/lib/realtime/server";
import { LayananValidation } from "@/lib/layanan-cms/schema";
import { LayananConflict, readLayananSnapshot, writeLayanan } from "@/lib/layanan-cms/server";

export const dynamic = "force-dynamic";
const PATHS = ["/layanan-akademik", "/kontak", "/faq"];
const fail = (status, error, path) => noStore({ success: false, error, path }, { status });

export async function GET() {
  if (!(await auth())?.user) return fail(401, "Masuk kembali untuk membuka CMS.");
  try {
    return noStore({ success: true, data: await readLayananSnapshot() });
  } catch (error) {
    console.error("[layanan-cms] read", error);
    return fail(500, "Konten layanan gagal dimuat.");
  }
}

async function write(request, action) {
  if (!(await auth())?.user) return fail(401, "Masuk kembali untuk menyimpan perubahan.");
  const body = await request.json().catch(() => null);
  if (typeof body?.revision !== "string" || body.revision.length > 100) return fail(422, "Versi draf tidak valid.");
  try {
    const data = await writeLayanan(action, body.revision, body.value);
    if (action === "publish") {
      PATHS.forEach((path) => revalidatePath(path));
      await refreshSite(PATHS);
    }
    return noStore({ success: true, data });
  } catch (error) {
    if (error instanceof LayananValidation) return fail(422, error.message, error.path);
    if (error instanceof LayananConflict || ["P2002", "P2034"].includes(error.code)) {
      return fail(409, error instanceof LayananConflict ? error.message : "Versi di server sudah berubah.");
    }
    console.error("[layanan-cms]", action, error);
    return fail(500, "Perubahan gagal diproses. Coba lagi.");
  }
}

export const PUT = (request) => write(request, "save");
export const POST = (request) => write(request, "publish");
export const DELETE = (request) => write(request, "discard");
