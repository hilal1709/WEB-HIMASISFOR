import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { noStore } from "@/lib/layanan-server";
import { refreshSite } from "@/lib/realtime/server";
import { FaqValidation } from "@/lib/faq-cms/schema";
import { FaqConflict, readFaqDesks, readFaqSnapshot, writeFaq } from "@/lib/faq-cms/server";

export const dynamic = "force-dynamic";
const fail = (status, error, path) => noStore({ success: false, error, path }, { status });

export async function GET() {
  if (!(await auth())?.user) return fail(401, "Masuk kembali untuk membuka CMS FAQ.");
  try {
    const [data, desks] = await Promise.all([readFaqSnapshot(), readFaqDesks()]);
    return noStore({ success: true, data, desks });
  } catch (error) {
    console.error("[faq-cms] read", error.code ?? error.name);
    return fail(500, "Konten FAQ gagal dimuat.");
  }
}

async function write(request, action) {
  if (!(await auth())?.user) return fail(401, "Masuk kembali untuk menyunting FAQ.");
  const body = await request.json().catch(() => null);
  if (typeof body?.revision !== "string" || body.revision.length > 100) return fail(422, "Revisi FAQ tidak valid.");
  try {
    const data = await writeFaq(action, body.revision, body.value);
    if (action === "publish") {
      revalidatePath("/faq");
      await refreshSite(["/faq"]);
    }
    return noStore({ success: true, data });
  } catch (error) {
    if (error instanceof FaqValidation) return fail(422, error.message, error.path);
    if (error instanceof FaqConflict || ["P2002", "P2034"].includes(error.code)) {
      return fail(409, error instanceof FaqConflict ? error.message : "Versi di server sudah berubah.");
    }
    console.error("[faq-cms]", action, error.code ?? error.name);
    return fail(500, "Perubahan FAQ gagal diproses. Coba lagi.");
  }
}

export const PUT = (request) => write(request, "save");
export const POST = (request) => write(request, "publish");
export const DELETE = (request) => write(request, "discard");
