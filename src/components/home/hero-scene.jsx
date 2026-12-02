"use client";
import { useLayoutEffect as useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap, SplitText } from "@/lib/scroll";
import { prefersReducedMotion } from "@/lib/motion";
import { HOME_DEFAULTS } from "@/lib/home-cms/defaults";

const ext = (href = "") => (/^https?:\/\//.test(href) ? { target: "_blank", rel: "noopener noreferrer" } : {});
import { useIntroReady } from "@/components/intro-loader";
import { Magnetic } from "@/components/motion/magnetic";
import { Container, PillLink } from "./shared";
import { VideoButton } from "./video-player";
import { ElvoPeek } from "./elvo-peek";

/**
 * Hero kampus full-bleed: video b-roll senyap (dipotong dari video Mawapres) sebagai latar,
 * panel navy solid (tanpa gradien) berisi judul serif. Video berhenti saat keluar layar;
 * reduced-motion / hemat data → poster diam.
 */
export function HeroScene({ content: c = HOME_DEFAULTS.hero }) {
  const root = useRef(null);
  const video = useRef(null);
  const ready = useIntroReady();
  const [useVideo, setUseVideo] = useState(false);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    const saveData = navigator.connection?.saveData;
    setUseVideo(!prefersReducedMotion() && !saveData);
  }, []);

  // jeda saat hero tidak terlihat
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting && playing ? v.play().catch(() => {}) : v.pause()));
    io.observe(v);
    return () => io.disconnect();
  }, [useVideo, playing]);

  useEffect(() => {
    const el = root.current;
    if (!el || !ready) return;
    if (prefersReducedMotion()) {
      gsap.set(el.querySelectorAll("[data-hero-in]"), { autoAlpha: 1 });
      return;
    }
    let split;
    const ctx = gsap.context(() => {
      split = SplitText.create(el.querySelector("h1"), { type: "lines", mask: "lines" });
      gsap
        .timeline({ defaults: { ease: "expo.out" } })
        .set(el.querySelectorAll("[data-hero-in]"), { autoAlpha: 1 })
        .from(el.querySelector("[data-hero-panel]"), { clipPath: "inset(0 100% 0 0)", duration: 1.2, ease: "expo.inOut" })
        .from(split.lines, { yPercent: 110, duration: 1.1, stagger: 0.1 }, "-=0.45")
        .from(el.querySelectorAll("[data-hero-fade]"), { y: 16, opacity: 0, duration: 0.9, stagger: 0.08 }, "-=0.7");
      gsap.fromTo(el.querySelector("[data-hero-media]"), { scale: 1.12 }, { scale: 1, duration: 2.6, ease: "power3.out" });
    }, el);
    return () => {
      ctx.revert();
      split?.revert();
    };
  }, [ready, c.titleLead, c.titleAccent, c.titleTail]);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  return (
    <section ref={root} id="beranda" className="relative isolate flex min-h-[calc(100svh-8.5rem)] overflow-hidden bg-maroon-deep">
      <div data-hero-media className="absolute inset-0 -z-10">
        {useVideo ? (
          <video ref={video} src={c.background.src} poster={c.background.poster} autoPlay muted loop playsInline preload="auto" aria-hidden className="h-full w-full object-cover" />
        ) : (
          <Image src={c.background.poster} alt="" fill priority sizes="100vw" className="object-cover" />
        )}
        <div className="absolute inset-0 bg-maroon-deep/20" />
      </div>

      <Container className="flex w-full items-end pb-28 pt-12 md:pb-36 md:pt-16">
        <div data-hero-in data-hero-panel className="invisible w-full min-w-0 max-w-2xl border-t-4 border-gold bg-maroon/[0.92] p-5 text-white sm:p-7 md:p-10">
          <h1 key={`${c.titleLead}|${c.titleAccent}|${c.titleTail}`} className="font-serif text-[clamp(1.75rem,3.6vw,3.25rem)] font-normal leading-[1.08] tracking-[-0.01em] [overflow-wrap:anywhere]">
            {c.titleLead} {c.titleAccent && <em className="italic text-gold-soft">{c.titleAccent}</em>} {c.titleTail}
          </h1>
          <p data-hero-fade className="mt-5 max-w-lg text-pretty text-[16.5px] leading-relaxed text-white/75">
            {c.body}
          </p>
          <div data-hero-fade className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            {c.primary?.label && (
              <Magnetic strength={0.2}>
                <PillLink href={c.primary.href} variant="gold" {...ext(c.primary.href)}>
                  {c.primary.label}
                </PillLink>
              </Magnetic>
            )}
            {c.secondary?.label && (
              <PillLink href={c.secondary.href} variant="outline-light" {...ext(c.secondary.href)}>
                {c.secondary.label}
              </PillLink>
            )}
            {c.story?.src && c.storyLabel && <VideoButton video={c.story}>{c.storyLabel}</VideoButton>}
          </div>
        </div>
      </Container>

      <div className="pointer-events-none absolute bottom-24 right-[16%] z-10 hidden lg:block">
        <div className="relative">
          <ElvoPeek pose={c.mascot.pose} size={170} say={c.mascot.say} />
        </div>
      </div>

      {useVideo && (
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Jeda video latar" : "Putar video latar"}
          className="absolute right-5 top-4 grid size-11 place-items-center rounded-full border border-white/40 bg-maroon-deep/60 text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-navy md:right-8"
        >
          {playing ? (
            <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="currentColor"><rect x="3.5" y="3" width="3" height="10" rx="1" /><rect x="9.5" y="3" width="3" height="10" rx="1" /></svg>
          ) : (
            <svg aria-hidden viewBox="0 0 16 16" className="ml-0.5 size-4" fill="currentColor"><path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7z" /></svg>
          )}
        </button>
      )}
    </section>
  );
}
