import { SiteHeader, Topbar } from "@/components/home/site-header";
import { SiteFooter } from "@/components/home/site-footer";
import { HeadingStyle } from "@/components/home/shared";
import { AosReady } from "@/components/motion/aos-provider";
import { PageCurtain } from "@/components/motion/page-curtain";
import { CURTAIN_KEY } from "@/lib/beasiswa-content";
import { BeasiswaProvider } from "./beasiswa-provider";
import { BeasiswaHero } from "./beasiswa-hero";
import { CoverageRuler } from "./coverage-ruler";
import { PassportCheck } from "./passport-check";
import { YearDial } from "./year-dial";
import { Obligations } from "./obligations";
import { WalletClosing } from "./wallet-closing";

const views = { hero: BeasiswaHero, spektrum: CoverageRuler, cek: PassportCheck, jadwal: YearDial, kewajiban: Obligations, dompet: WalletClosing };

export function BeasiswaPageView({ data, preview = false }) {
  const copy = data.copy.halaman;
  return (
    <div className="kampus" data-aos-wait>
      {!preview && <PageCurtain storageKey={CURTAIN_KEY} title={copy.curtainTitle} accent={copy.curtainAccent} label={copy.curtainLabel} />}
      <Topbar />
      <SiteHeader />
      <BeasiswaProvider data={data} preview={preview}>
        <HeadingStyle value="ticks">
          <main>
            {!data.blocks.some((block) => block.key === "hero" && block.visible) && <h1 className="sr-only">{copy.title}</h1>}
            {data.blocks.filter((block) => block.visible).map(({ key }) => {
              const View = views[key];
              return <View key={key} />;
            })}
          </main>
        </HeadingStyle>
      </BeasiswaProvider>
      <SiteFooter />
      <AosReady />
    </div>
  );
}
