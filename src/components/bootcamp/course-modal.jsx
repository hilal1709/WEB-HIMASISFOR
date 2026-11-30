"use client";
import { useEffect } from "react";
import { motion } from "motion/react";
import { registrationLink, safeLink } from "@/lib/bootcamp-cms/form";
import { Modal, ModalContent, ModalTitle, ModalDescription } from "@/components/ui/modal";
import { LordIcon } from "@/components/media/lord-icon";
import { cn } from "@/lib/utils";
import { CoverArt } from "./cover-art";
import { useBootcamp, useBootcampCopy, BootcampSampleTag } from "./bootcamp-provider";

/** Modal kursus: sampul, daftar pelajaran (pelajaran pertama gratis dicoba), Tambah ke rencana, ‹ › dalam hasil filter. */
export function CourseModal({ slug, onSlug, onClose }) {
  const copy = useBootcampCopy("courseModal");
  const { filtered, courses, bySlug, inPlan, togglePlan, tracksByKey, levels, preview } = useBootcamp();
  const c = slug ? bySlug(slug) : null;
  const list = filtered.some((x) => x.slug === slug) ? filtered : courses;
  const idx = list.findIndex((x) => x.slug === slug);
  const on = c ? inPlan(c.slug) : false;

  useEffect(() => {
    if (c) history.replaceState(null, "", `#course-${encodeURIComponent(c.slug)}`);
  }, [c]);

  const step = (d) => list.length > 1 && onSlug(list[(idx + d + list.length) % list.length].slug);
  const registration = c?.registration ?? { mode: "closed" };
  const href = registration.mode === "form" ? registrationLink("course", c.slug, preview) : safeLink(registration.href, true);
  const registrationClass = cn("inline-flex h-11 items-center rounded-md px-4 text-[14px] font-semibold transition-colors", href ? "bg-gold text-navy hover:bg-gold-soft" : "cursor-not-allowed bg-line/60 text-text/45");

  return (
    <Modal open={!!c} onOpenChange={(o) => !o && onClose()}>
      <ModalContent
        className="max-h-[calc(100dvh-2rem)] max-w-xl overflow-y-auto overscroll-contain p-0"
        closeLabel={copy("close")}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
      >
        {c && (
          <>
            <div className="bg-cream-2/70 px-10 pb-2 pt-8">
              <motion.div key={c.slug} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35 }}>
                <CoverArt topic={tracksByKey[c.topic]?.art} slug={c.slug} cover={c.cover} alt={c.coverAlt} className="mx-auto h-auto w-full max-w-[210px] text-navy" />
              </motion.div>
            </div>
            <div className="px-7 pb-2 pt-6">
              <span className="kicker text-[10.5px] text-maroon">{tracksByKey[c.topic]?.label} · {levels.find((l) => l.key === c.level)?.label}</span>
              <ModalTitle className="mt-1.5 text-[1.6rem]">{c.title}</ModalTitle>
              <ModalDescription className="mt-1">
                {c.hours}{" "}{copy("jamTotalSaran")}{c.perWeek}{" "}{copy("jamPerMinggu")}{c.certified && " " + copy("sertifikatDigitalSetelahKuisAkhir")}
              </ModalDescription>
              {c.lead && <p className="mt-3 text-sm text-navy/75">{c.lead}</p>}
              <ol className="mt-5 divide-y divide-line border-y border-line">
                {c.lessons.map((l, i) => (
                  <li key={i} className="flex items-center gap-4 py-3 text-[14.5px]">
                    <span className="tabular w-5 shrink-0 text-[12px] text-text/45">{String(i + 1).padStart(2, "0")}</span>
                    <span className="min-w-0 flex-1 text-navy">{l.t}</span>
                    {i === 0 && c.trial && (safeLink(c.trialHref) ? <a className="rounded bg-gold/20 px-2 py-0.5 text-[11px] font-semibold text-navy underline" href={safeLink(c.trialHref)}>{copy("gratisDicoba")}</a> : <span className="rounded bg-gold/20 px-2 py-0.5 text-[11px] font-semibold text-navy">{copy("gratisDicoba")}</span>)}
                    <span className="tabular shrink-0 text-[12.5px] text-text/50">{l.min}{" "}{copy("mnt")}</span>
                  </li>
                ))}
              </ol>
              {c.sample && <BootcampSampleTag className="mt-4" />}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 px-7 py-5">
              <div className="flex gap-2">
                {[-1, 1].map((d) => (
                  <button key={d} type="button" onClick={() => step(d)} aria-label={d < 0 ? copy("kursusSebelumnya") : copy("kursusBerikutnya")} className="grid size-9 place-items-center rounded-full border border-line text-navy transition-colors hover:border-navy">
                    <svg aria-hidden viewBox="0 0 16 16" className={cn("size-3.5", d < 0 && "rotate-180")}>
                      <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                {href ? <a href={href} target={registration.mode === "link" ? "_blank" : undefined} rel={registration.mode === "link" ? "noopener noreferrer" : undefined} className={registrationClass}>
                  {registration.mode === "link" ? copy("daftarCourse") : copy("isiFormPendaftaran")}
                </a> : <button type="button" disabled className={registrationClass}>{copy("segeraDibuka")}</button>}
                <button
                  type="button"
                  onClick={() => togglePlan(c.slug)}
                  aria-pressed={on}
                  className={cn(
                    "group inline-flex h-11 items-center gap-2 rounded-md px-5 text-[14.5px] font-semibold transition-[background-color,color,transform] duration-300 active:scale-[0.98]",
                    on ? "bg-navy text-white" : "bg-maroon text-white hover:bg-maroon-deep"
                  )}
                >
                  <LordIcon key={on ? "on" : "off"} name={on ? "check" : "plus-circle"} size={20} trigger={on ? "once" : "hover"} target=".group" colors="primary:#ffffff,secondary:#c9a227" />
                  {on ? copy("sudahDiRencana") : copy("tambahKeRencana")}
                </button>
              </div>
            </div>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}
