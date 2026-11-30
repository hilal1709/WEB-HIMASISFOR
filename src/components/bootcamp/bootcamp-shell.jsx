import { BANNER_KEY, CURTAIN_KEY } from "@/lib/bootcamp-content";
import { SiteHeader, Topbar } from "@/components/home/site-header";
import { SiteFooter } from "@/components/home/site-footer";
import { AosReady } from "@/components/motion/aos-provider";
import { HeadingStyle } from "@/components/home/shared";
import { PageCurtain } from "@/components/motion/page-curtain";
import { BootcampProvider } from "./bootcamp-provider";
import { BootcampHero } from "./bootcamp-hero";
import { Catalog } from "./catalog";
import { SyllabusPlayhead } from "./syllabus-playhead";
import { MentorStack } from "./mentor-stack";
import { CertificateLens } from "./certificate-lens";
import { PricingTiers } from "./pricing-tiers";
import { PlanDock } from "./plan-dock";
import { BootcampClosing } from "./bootcamp-closing";

export function BootcampShell({ data, preview = false }) {
  const { sections, copy } = data;
  return (
    <div className="kampus" data-aos-wait>
      {!preview && <PageCurtain storageKey={CURTAIN_KEY} kicker={copy.page.curtainKicker} title={copy.page.curtainTitle} accent={copy.page.curtainAccent} label={copy.page.curtainLabel} />}
      <Topbar />
      <SiteHeader />
      <BootcampProvider data={data} preview={preview} bannerKey={preview ? null : BANNER_KEY}>
        <HeadingStyle value="split">
          <main>
            <BootcampHero />
            <Catalog />
            {sections.syllabus && <SyllabusPlayhead />}
            {sections.mentors && <MentorStack />}
            {sections.certificate && <CertificateLens />}
            {sections.pricing && <PricingTiers />}
            {sections.closing && <BootcampClosing />}
          </main>
        </HeadingStyle>
        <PlanDock />
      </BootcampProvider>
      <SiteFooter />
      <AosReady />
    </div>
  );
}
