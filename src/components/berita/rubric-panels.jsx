"use client";
import { useLayoutEffect as useEffect, useRef } from "react";
import { gsap } from "@/lib/scroll";
import { prefersReducedMotion } from "@/lib/motion";
import { Container, SectionHeader } from "@/components/home/shared";
import { NewsColumns } from "./news-columns";
import { ArticleJournal } from "./article-journal";
import { TearoffCalendar } from "./tearoff-calendar";
import { useWarta } from "./warta-provider";

/** Panel rubrik aktif. Berganti dengan tirai halaman (clip-path GSAP). */
export function RubricPanels() {
  const { rubric, config } = useWarta();
  const ref = useRef(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (prefersReducedMotion() || !ref.current) return;
    const t = gsap.fromTo(ref.current, { clipPath: "inset(0 0 0 100%)", opacity: 0.4 }, { clipPath: "inset(0 0 0 0%)", opacity: 1, duration: 0.7, ease: "expo.out", clearProps: "clipPath" });
    return () => t.kill();
  }, [rubric]);

  const h = config.rubrics[rubric];
  const title = [h.title, h.accent];

  return (
    <section className="py-12 md:py-16">
      <Container>
        <div ref={ref} id={`panel-${rubric}`} role="tabpanel" aria-label={title.join(" ").trim() || h.label}>
          <SectionHeader title={title} body={h.description} />
          <div className="mt-10">
            {rubric === "berita" && <NewsColumns />}
            {rubric === "artikel" && <ArticleJournal />}
            {rubric === "agenda" && <TearoffCalendar />}
          </div>
        </div>
      </Container>
    </section>
  );
}
