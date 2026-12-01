"use client";
import { Container, SceneTitle } from "@/components/home/shared";
import { ElvoPeek } from "@/components/home/elvo-peek";
import { faqPhrase } from "@/lib/faq-cms/copy";
import { useFaq } from "./faq-provider";

/** Penutup: tiga jalan lanjut bila kartu belum cukup. Tanpa CTA PMB (tidak mengulang beranda). */
export function FaqClosing() {
  const { copy: { closing }, settings, references } = useFaq();
  if (!closing.title && !closing.accent && !closing.body && !references.length) return null;
  return (
    <section className="relative overflow-hidden border-t border-line bg-white pb-20 pt-16 md:pb-24 md:pt-20">
      <Container>
        <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-2xl">
            {(closing.title || closing.accent) && <SceneTitle title={[closing.title, closing.accent]} />}
            {closing.body && <p data-aos="fade-up" data-aos-delay="100" className="mt-4 max-w-lg text-pretty text-[16px] leading-relaxed text-text/65">{closing.body}</p>}
          </div>
          {settings.closingPose && <div className="pointer-events-none hidden lg:block">
            <div className="relative">
              <ElvoPeek pose={settings.closingPose} size={110} side="left" say={closing.mascotText}
                label={faqPhrase(closing.mascotLabel, { text: closing.mascotText }) || closing.mascotText} />
            </div>
          </div>}
        </div>

        {references.length > 0 && <ul className="mt-12 grid gap-4 sm:grid-cols-3">
          {references.map((l, i) => (
            <li key={l.key} data-aos="fade-up" data-aos-delay={Math.min(i, 3) * 80}>
              <a href={l.href} className="fq-next group">
                {closing.linkPrefix && <span className="fq-callno tabular">{`${closing.linkPrefix}·${String(i + 1).padStart(2, "0")}`}</span>}
                {l.kicker && <span className="mt-3 block kicker text-[11px] text-maroon">{l.kicker}</span>}
                <span className="mt-1 block font-serif text-[1.2rem] leading-tight text-navy">{l.title}</span>
                <svg aria-hidden viewBox="0 0 16 16" className="mt-5 size-4 text-maroon transition-transform duration-500 ease-cinematic group-hover:translate-x-1.5">
                  <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            </li>
          ))}
        </ul>}
      </Container>
    </section>
  );
}
