import { CURTAIN_KEY } from "@/lib/faq-content";
import { SiteHeader, Topbar } from "@/components/home/site-header";
import { SiteFooter } from "@/components/home/site-footer";
import { AosReady } from "@/components/motion/aos-provider";
import { HeadingStyle } from "@/components/home/shared";
import { PageCurtain } from "@/components/motion/page-curtain";
import { FaqProvider } from "./faq-provider";
import { FaqHero } from "./faq-hero";
import { CatalogCards } from "./catalog-cards";
import { AskModal } from "./ask-modal";
import { FaqClosing } from "./faq-closing";

export function FaqPageView({ data, preview = false }) {
  const { copy: { loading }, settings } = data;
  const curtainKey = preview ? `${CURTAIN_KEY}:pratinjau` : CURTAIN_KEY;
  return (
    <div className="kampus" data-aos-wait>
      {settings.showCurtain && <PageCurtain storageKey={curtainKey} title={loading.title} accent={loading.accent} kicker={loading.kicker} label={loading.curtainLabel} />}
      <Topbar />
      <SiteHeader />
      <FaqProvider data={data} preview={preview}>
        <HeadingStyle value="catalog">
          <main>
            <FaqHero curtainKey={curtainKey} />
            <CatalogCards />
            {settings.showClosing && <FaqClosing />}
          </main>
        </HeadingStyle>
        {settings.showAsk && <AskModal />}
      </FaqProvider>
      <SiteFooter />
      <AosReady />
    </div>
  );
}
