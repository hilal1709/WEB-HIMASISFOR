import { SiteHeader, Topbar } from "@/components/home/site-header";
import { SiteFooter } from "@/components/home/site-footer";
import { AosReady } from "@/components/motion/aos-provider";
import { PageCurtain } from "@/components/motion/page-curtain";
import { CURTAIN_KEY } from "@/lib/kontak-content";
import { KontakView } from "./kontak-view";

export function KontakPage({ data, preview = false }) {
  return (
    <div className="kampus" data-aos-wait>
      {!preview && data.settings.showCurtain && <PageCurtain storageKey={CURTAIN_KEY} {...data.copy.curtain} />}
      <Topbar />
      <SiteHeader />
      <main><KontakView data={data} preview={preview} /></main>
      <SiteFooter />
      <AosReady />
    </div>
  );
}
