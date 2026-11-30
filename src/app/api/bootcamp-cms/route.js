import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { noStore } from "@/lib/layanan-server";
import { refreshSite } from "@/lib/realtime/server";
import { BootcampConflict, BootcampValidation, bootcampSnapshot, writeBootcamp } from "@/lib/bootcamp-cms/server";

export const dynamic = "force-dynamic";
const fail = (status, error) => noStore({ success: false, error }, { status });

export async function GET() {
  if (!(await auth())?.user) return fail(401, "Sesi admin diperlukan.");
  try {
    return noStore({ success: true, data: await bootcampSnapshot() });
  } catch (error) {
    console.error("[bootcamp-cms] read", error);
    return fail(500, "Konten gagal dimuat.");
  }
}

async function write(request, action) {
  if (!(await auth())?.user) return fail(401, "Sesi admin diperlukan.");
  const body = await request.json().catch(() => null);
  if (typeof body?.revision !== "string") return fail(422, "Revisi tidak valid.");
  try {
    const data = await writeBootcamp(action, body.revision, body.value);
    if (action === "publish") {
      revalidatePath("/bootcamp");
      await refreshSite(["/bootcamp"]);
    }
    return noStore({ success: true, data });
  } catch (error) {
    if (error instanceof BootcampConflict || ["P2034", "P2002"].includes(error.code)) return fail(409, "Versi di server sudah berubah. Muat ulang sebelum menyimpan.");
    if (error instanceof BootcampValidation) return fail(422, error.message);
    console.error("[bootcamp-cms]", action, error);
    return fail(500, "Perubahan gagal diproses. Coba lagi.");
  }
}

export const PUT = (request) => write(request, "save");
export const POST = (request) => write(request, "publish");
export const DELETE = (request) => write(request, "discard");
