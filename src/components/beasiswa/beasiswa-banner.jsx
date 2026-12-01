"use client";
import { useEffect, useMemo, useState } from "react";
import { BANNER_KEY } from "@/lib/beasiswa-content";
import { phrase } from "@/lib/beasiswa-cms/copy";
import { dateLabel as fmtDate } from "@/lib/beasiswa-cms/schedule";
import { Banner } from "@/components/ui/banner";
import { LordIcon } from "@/components/media/lord-icon";
import { useToast } from "@/components/ui/toast";
import { PlaceholderTag } from "@/components/home/shared";
import { downloadDeadlinesIcs } from "@/lib/ics";
import { useBeasiswa } from "./beasiswa-provider";

/**
 * Pengumuman periode pendaftaran terdekat (brand). Isi CMS `notice` didahulukan; bila kosong diturunkan dari
 * jendela pendaftaran: yang sedang buka & paling cepat tutup, atau yang paling cepat buka. Ditutup → hilang selama sesi.
 */
export function BeasiswaBanner({ className }) {
  const { copy, items, notice, open, preview } = useBeasiswa();
  const c = copy.banner;
  const toast = useToast();
  const [show, setShow] = useState(false);

  useEffect(() => {
    let hidden = false;
    try {
      hidden = !preview && sessionStorage.getItem(BANNER_KEY) === "1";
    } catch {}
    setShow(!hidden);
  }, [preview]);

  const target = useMemo(() => {
    const withWin = items.filter((s) => s.window);
    const openNow = withWin.filter((s) => s.window.state === "buka").sort((a, b) => a.window.close - b.window.close);
    return openNow[0] ?? withWin.sort((a, b) => a.window.open - b.window.open)[0] ?? null;
  }, [items]);

  const manual = notice.mode === "manual";
  if (!show || notice.mode === "off" || (manual ? !notice.title && !notice.body : !target)) return null;

  const w = target?.window;
  const active = w?.state === "buka";
  const title = manual ? notice.title : phrase(active ? c.openTitle : c.nextTitle, { nama: target.name, hari: w.days });
  const body = manual ? notice.body : phrase(active ? c.openBody : c.nextBody, {
    periode: w.label ? w.label.toLowerCase() : c.defaultPeriod, buka: fmtDate(w.open),
    tutup: fmtDate(w.close, active ? { day: "numeric", month: "long" } : { day: "numeric", month: "short", year: "numeric" }),
  });

  const save = () => {
    if (!w) return;
    const ok = downloadDeadlinesIcs([{ uid: `beasiswa-${target.slug}`, title: phrase(c.calendarTitle, { nama: target.name }), date: w.close, dateKey: w.closeDate, description: [target.org, w.label].filter(Boolean).join(" · ") }], {
      filename: `tenggat-${target.slug}.ics`,
    });
    if (ok) toast.success(copy.toast.reminderSaved, { appearance: "beasiswa", description: copy.toast.reminderSavedBody });
  };

  const dismiss = () => {
    setShow(false);
    if (!preview) { try { sessionStorage.setItem(BANNER_KEY, "1"); } catch {} }
  };

  return (
    <div className={className}>
        <Banner
          variant="brand"
          dismissible
          dismissLabel={c.dismiss}
          onDismiss={dismiss}
          title={title}
          action={
            w && (
              <button
                type="button"
                onClick={save}
                className="group hidden h-10 items-center gap-2 rounded-md bg-gold px-4 text-sm font-semibold text-navy transition-[background-color,transform] duration-300 hover:bg-gold-soft active:scale-[0.97] sm:inline-flex"
              >
                <LordIcon name="calendar" size={20} target=".group" colors="primary:#14213d,secondary:#6e1423" />
                {c.remind}
              </button>
            )
          }
        >
          <span>{body}</span>{" "}
          {target && (
            <button type="button" onClick={() => open(target.slug)} className="font-semibold text-gold-soft underline decoration-gold/50 underline-offset-4">
              {c.detail}
            </button>
          )}
          {w && (
            <button type="button" onClick={save} className="mt-2 block text-[13px] font-semibold text-gold-soft underline decoration-gold/50 underline-offset-4 sm:hidden">
              {c.remind}
            </button>
          )}
          {!manual && target?.sample && copy.halaman.sample && <PlaceholderTag tone="dark" className="mt-2">{copy.halaman.sample}</PlaceholderTag>}
        </Banner>
    </div>
  );
}
