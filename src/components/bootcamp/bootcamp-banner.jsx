"use client";
import { useLayoutEffect as useEffect, useRef, useState } from "react";
import { animate } from "animejs";
import { prefersReducedMotion } from "@/lib/motion";
import { Banner } from "@/components/ui/banner";
import { refreshScroll, useBootcamp, useBootcampCopy, BootcampSampleTag } from "./bootcamp-provider";

/**
 * Pengumuman pendaftaran kohort (brand) + bar kursi terisi yang tumbuh saat terlihat (anime.js).
 * Ditutup → tidak muncul lagi selama sesi.
 */
export function BootcampBanner() {
  const copy = useBootcampCopy("banner");
  const { notice, nextCohort: next, openCohort, cohortBy, bannerKey } = useBootcamp();
  const nextCohort = (notice.targetSlug && cohortBy(notice.targetSlug)) || next;
  const [show, setShow] = useState(false);
  const bar = useRef(null);
  const taken = nextCohort ? nextCohort.seats - nextCohort.seatsLeft : 0;
  const pct = nextCohort ? Math.round((taken / nextCohort.seats) * 100) : 0;
  const key = bannerKey ? `${bannerKey}:${notice.title}:${notice.body}:${notice.targetSlug}` : null;

  useEffect(() => {
    let hidden = false;
    try {
      hidden = key && sessionStorage.getItem(key) === "1";
    } catch {}
    setShow(!hidden);
    if (!hidden) refreshScroll();
  }, [key]);

  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      el.style.width = `${pct}%`;
      return;
    }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      animate(el, { width: ["0%", `${pct}%`], duration: 1400, ease: "outExpo", delay: 200 });
    });
    io.observe(el);
    return () => io.disconnect();
  }, [pct, show]);

  if (!show || !notice.visible || !notice.title || notice.autoTitle && !nextCohort) return null;

  return (
    <div
      data-aos="fade-up"
    >
      <Banner
        key={key ?? undefined}
        variant="brand"
        dismissible
        dismissLabel={copy("dismiss")}
        onDismiss={() => {
          try { if (key) sessionStorage.setItem(key, "1"); } catch {}
          setShow(false);
          refreshScroll();
        }}
        title={notice.autoTitle ? notice.title.replace("{title}", nextCohort.title) : notice.title}
        action={
          nextCohort && <button
            type="button"
            onClick={() => openCohort(nextCohort.slug)}
            className="hidden h-10 items-center rounded-md bg-gold px-4 text-sm font-semibold text-navy transition-[background-color,transform] duration-300 hover:bg-gold-soft active:scale-[0.97] sm:inline-flex"
          >{copy("amankanKursi")}</button>
        }
      >
        <span>{notice.body}</span>
        {nextCohort && <span className="mt-3 flex max-w-md items-center gap-3">
          <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/15" role="meter" aria-valuemin={0} aria-valuemax={nextCohort.seats} aria-valuenow={taken} aria-label={copy("kursiTerisi")}>
            <span ref={bar} className="absolute inset-y-0 left-0 w-0 rounded-full bg-gold" />
          </span>
          <span className="tabular shrink-0 text-[12.5px] text-white/75">{copy("sisa")}{" "}<b className="font-semibold text-gold-soft">{nextCohort.seatsLeft}</b>{" "}{copy("dari")}{" "}{nextCohort.seats}{" "}{copy("kursi")}</span>
        </span>}
        {nextCohort && <button type="button" onClick={() => openCohort(nextCohort.slug)} className="mt-2 block text-[13px] font-semibold text-gold-soft underline decoration-gold/50 underline-offset-4 sm:hidden">{copy("amankanKursi")}</button>}
        {(notice.sample || nextCohort?.sample) && <BootcampSampleTag tone="dark" className="mt-2" />}
      </Banner>
    </div>
  );
}
