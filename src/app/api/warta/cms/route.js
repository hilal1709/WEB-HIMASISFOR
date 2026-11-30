import { auth } from "@/auth";
import { noStore } from "@/lib/layanan-server";
import { refreshWarta } from "@/lib/berita-server";
import { WartaProblem, wartaInventory, wartaSnapshot, writeWarta } from "@/lib/warta-cms-server";
import { WARTA_KINDS } from "@/lib/warta-items";

export const dynamic = "force-dynamic";
const fail = (status, error, fields) => noStore({ success: false, error, fields }, { status });
const allowedKinds = ["halaman", ...WARTA_KINDS];
const actions = ["save", "publish", "discard", "delete", "unpublish"];

function handleError(error) {
  if (error instanceof WartaProblem) return fail(error.status, error.message, error.fields);
  if (["P2034", "P2002", "P2025"].includes(error?.code)) return fail(409, "Versi di server berubah. Muat ulang data.");
  console.error("[warta-cms]", error);
  return fail(500, "Perubahan gagal diproses. Coba lagi.");
}

export async function GET(request) {
  if (!(await auth())?.user) return fail(401, "Masuk sebagai admin untuk mengakses CMS.");
  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind");
  const key = searchParams.get("key") ?? "";
  if (kind && (!allowedKinds.includes(kind) || key.length > 40)) return fail(404, "Konten tidak ditemukan.");
  try {
    const data = kind ? await wartaSnapshot(kind, key) : await wartaInventory();
    return noStore({ success: true, data });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request) {
  if (!(await auth())?.user) return fail(401, "Masuk sebagai admin untuk mengakses CMS.");
  const body = await request.json().catch(() => null);
  if (!allowedKinds.includes(body?.kind) || !actions.includes(body?.action) ||
    typeof body?.revision !== "string" || typeof body?.key !== "string" || body.key.length > 40 ||
    (body.action === "save" && (!body.value || typeof body.value !== "object" || Array.isArray(body.value)))) {
    return fail(422, "Permintaan tidak valid.");
  }
  try {
    const data = await writeWarta(body);
    if (["publish", "delete", "unpublish"].includes(body.action)) await refreshWarta();
    return noStore({ success: true, data });
  } catch (error) {
    return handleError(error);
  }
}
