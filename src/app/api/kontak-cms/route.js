import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { noStore } from "@/lib/layanan-server";
import { refreshSite } from "@/lib/realtime/server";
import { KontakValidation } from "@/lib/kontak-cms/schema";
import { KontakConflict, readKontakSnapshot, writeKontak } from "@/lib/kontak-cms/server";

export const dynamic = "force-dynamic";
const fail = (status, error, path) => noStore({ success: false, error, path }, { status });

export async function GET() {
  if (!(await auth())?.user) return fail(401, "Masuk kembali untuk membuka editor Kontak.");
  try {
    return noStore({ success: true, data: await readKontakSnapshot() });
  } catch (error) {
    console.error("[kontak-cms] read", error.code ?? error.name);
    return fail(500, "Konten Kontak gagal dimuat.");
  }
}

async function write(request, action) {
  if (!(await auth())?.user) return fail(401, "Masuk kembali untuk menyunting Kontak.");
  const body = await request.json().catch(() => null);
  if (typeof body?.revision !== "string" || body.revision.length > 100) return fail(422, "Revisi Kontak tidak valid.");
  try {
    const data = await writeKontak(action, body.revision, body.value);
    if (action === "publish") {
      const paths = ["/kontak", "/faq"];
      paths.forEach((path) => revalidatePath(path));
      await refreshSite(paths);
    }
    return noStore({ success: true, data });
  } catch (error) {
    if (error instanceof KontakValidation) return fail(422, error.message, error.path);
    if (error instanceof KontakConflict || ["P2002", "P2034"].includes(error.code)) {
      return fail(409, error instanceof KontakConflict ? error.message : "Versi di server sudah berubah.");
    }
    console.error("[kontak-cms]", action, error.code ?? error.name);
    return fail(500, "Perubahan gagal diproses. Coba lagi.");
  }
}

export const PUT = (request) => write(request, "save");
export const POST = (request) => write(request, "publish");
export const DELETE = (request) => write(request, "discard");
