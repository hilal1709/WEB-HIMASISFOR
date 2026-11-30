import { CURTAIN_KEY } from "@/lib/layanan-content";
import { SiteHeader, Topbar } from "@/components/home/site-header";
import { SiteFooter } from "@/components/home/site-footer";
import { AosReady } from "@/components/motion/aos-provider";
import { HeadingStyle } from "@/components/home/shared";
import { PageCurtain } from "@/components/motion/page-curtain";
import { AskElvo } from "./ask-elvo";
import { FindUs } from "./find-us";
import { LayananHero } from "./layanan-hero";
import { LayananProvider } from "./layanan-provider";
import { ServiceMenu } from "./service-menu";
import { Tracker, TrackerDialog } from "./tracker";

const VIEWS = { hero: LayananHero, katalog: ServiceMenu, pelacak: Tracker, lokasi: FindUs, bantuan: AskElvo };

export function LayananPageView({ data, preview = false }) {
  const { copy, blocks } = data;
  const visible = blocks.filter((block) => block.visible);
  return (
    <div className="kampus" data-aos-wait>
      {!preview && <PageCurtain storageKey={CURTAIN_KEY} title={copy.halaman.tiraiJudul} accent={copy.halaman.tiraiAksen} label={copy.halaman.tiraiMemuat} />}
      {preview && <p role="note" className="border-b border-gold bg-cream px-4 py-2 text-center text-sm font-medium text-navy">Pratinjau draf · formulir memakai data uji</p>}
      <Topbar />
      <SiteHeader />
      <LayananProvider data={data} preview={preview}>
        <HeadingStyle value="split">
          <main>
            {!visible.some(({ id }) => id === "hero") && <h1 className="sr-only">{copy.halaman.judul}</h1>}
            {visible.map(({ id }) => {
              const Block = VIEWS[id];
              return <Block key={id} />;
            })}
          </main>
        </HeadingStyle>
        {!visible.some(({ id }) => id === "pelacak") && <TrackerDialog />}
      </LayananProvider>
      <SiteFooter />
      <AosReady />
    </div>
  );
}
