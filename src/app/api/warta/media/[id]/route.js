import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { WARTA_MEDIA_PATH, wartaMediaId } from "@/lib/warta-config";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function GET(_request, { params }) {
  const { id } = await params;
  const missing = () => new Response(null, { status: 404, headers });
  if (!wartaMediaId(WARTA_MEDIA_PATH + id)) return missing();
  try {
    const media = await prisma.wartaMedia.findUnique({
      where: { id },
      select: { type: true, bytes: true, uses: { where: { visibleAt: { lte: new Date() } }, select: { owner: true }, take: 1 } },
    });
    if (!media || (!media.uses.length && !(await auth())?.user)) return missing();
    return new Response(media.bytes, { headers: { ...headers, "Content-Type": media.type } });
  } catch (error) {
    console.error("[warta-media] read", error);
    return new Response(null, { status: 503, headers });
  }
}
