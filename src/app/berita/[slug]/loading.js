import { readWartaConfig } from "@/lib/berita-server";
import { WARTA_DEFAULTS } from "@/lib/warta-config";
import { PressLoader } from "@/components/berita/press-loader";

export default async function Loading() {
  const { masthead, loading } = await readWartaConfig().catch(() => WARTA_DEFAULTS);
  return <PressLoader title={masthead.title} accent={masthead.accent} label={loading.reader} />;
}
