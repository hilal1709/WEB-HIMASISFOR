import { CURTAIN_KEY } from "@/lib/berita-content";
import { isBlockVisible } from "@/lib/warta-config";
import { SiteHeader, Topbar } from "@/components/home/site-header";
import { SiteFooter } from "@/components/home/site-footer";
import { AosReady } from "@/components/motion/aos-provider";
import { HeadingStyle } from "@/components/home/shared";
import { PageCurtain } from "@/components/motion/page-curtain";
import { WartaProvider } from "./warta-provider";
import { WartaCopyProvider } from "./warta-copy";
import { MastheadHero } from "./masthead-hero";
import { RubricIndex } from "./rubric-index";
import { WartaBanner } from "./warta-banner";
import { RubricPanels } from "./rubric-panels";
import { EventModal } from "./event-modal";
import { RedaksiClosing } from "./redaksi-closing";
import { Reader } from "./reader";

const blocks = { masthead: MastheadHero, index: RubricIndex, banner: WartaBanner, rubrics: RubricPanels, links: RedaksiClosing };

function SiteFrame({ children }) {
  return (
    <div className="kampus" data-aos-wait>
      <Topbar />
      <SiteHeader />
      {children}
      <SiteFooter />
      <AosReady />
    </div>
  );
}

export function WartaPage({ data, preview = false, initialEvent }) {
  const { config } = data;
  const indexData = { ...data, posts: data.posts.map(({ content, ...rest }) => rest) };
  const showHeading = isBlockVisible(config, "masthead");
  const showRubrics = isBlockVisible(config, "rubrics");

  return (
    <SiteFrame>
      {!preview && <PageCurtain storageKey={CURTAIN_KEY} title={config.masthead.title} accent={config.masthead.accent}
        kicker={config.loading.kicker} label={config.loading.curtain} />}
      <WartaProvider data={indexData} preview={preview} initialEvent={initialEvent} initialRubric={initialEvent ? "agenda" : undefined}>
        <HeadingStyle value="masthead">
          <main>
            {!showHeading && <h1 className="sr-only">{config.masthead.title} {config.masthead.accent}</h1>}
            {config.blocks.map(({ id, visible }) => {
              if (!visible || (id === "index" && !showRubrics)) return null;
              const Block = blocks[id];
              return <Block key={id} />;
            })}
          </main>
          <EventModal />
        </HeadingStyle>
      </WartaProvider>
    </SiteFrame>
  );
}

export function WartaReaderPage({ config, post, related, toc, structuredData }) {
  return (
    <SiteFrame>
      {structuredData && <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
      }} />}
      <main>
        <WartaCopyProvider value={config}><Reader post={post} related={related} toc={toc} /></WartaCopyProvider>
      </main>
    </SiteFrame>
  );
}
