import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { noStore } from "@/lib/layanan-server";
import { refreshSite } from "@/lib/realtime/server";
import { BeasiswaConflict, BeasiswaValidation, beasiswaSnapshot, writeBeasiswa } from "@/lib/beasiswa-cms/server";

export const dynamic = "force-dynamic";
const fail = (status, error) => noStore({ success: false, error }, { status });

export async function GET() {
  if (!(await auth())?.user) return fail(401, "Sesi admin diperlukan.");
  try {
    return noStore({ success: true, data: await beasiswaSnapshot() });
  } catch (error) {
    console.error("[beasiswa-cms] read", error.code ?? error.name);
    return fail(500, "Konten beasiswa gagal dimuat.");
  }
}

async function write(request, action) {
  if (!(await auth())?.user) return fail(401, "Sesi admin diperlukan.");
  const body = await request.json().catch(() => null);
  if (typeof body?.revision !== "string") return fail(422, "Revisi tidak valid.");
  try {
    const data = await writeBeasiswa(action, body.revision, body.value);
    if (action === "publish") {
      revalidatePath("/beasiswa", "layout");
      await refreshSite(["/beasiswa"]);
    }
    return noStore({ success: true, data });
  } catch (error) {
    if (error instanceof BeasiswaConflict || ["P2034", "P2002"].includes(error.code)) return fail(409, "Versi di server sudah berubah. Muat ulang draf.");
    if (error instanceof BeasiswaValidation) return fail(422, error.message);
    console.error("[beasiswa-cms] write", error.code ?? error.name);
    return fail(500, "Perubahan gagal disimpan. Coba lagi.");
  }
}

export const PUT = (request) => write(request, "save");
export const POST = (request) => write(request, "publish");
export const DELETE = (request) => write(request, "discard");
