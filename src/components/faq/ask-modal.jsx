"use client";
import { useLayoutEffect as useEffect, useId, useRef, useState } from "react";
import { animate } from "animejs";
import { DialogTitle, DialogDescription } from "@radix-ui/react-dialog";
import { faqPhrase, faqPhraseParts } from "@/lib/faq-cms/copy";
import { ASK_MIN, ASK_MAX } from "@/lib/faq-cms/schema";
import { prefersReducedMotion } from "@/lib/motion";
import { ResponsiveDialog } from "@/components/layanan/responsive-dialog";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { cardId, copyText, useFaq } from "./faq-provider";

/** Mengetik ulang teks huruf demi huruf saat `play` berubah (anime.js). */
function Typed({ text, play }) {
  const [n, setN] = useState(text.length);
  useEffect(() => {
    if (!play || prefersReducedMotion()) {
      setN(text.length);
      return;
    }
    const s = { v: 0 };
    setN(0);
    const a = animate(s, { v: text.length, duration: Math.min(900, text.length * 38), delay: 180, ease: "linear", onUpdate: () => setN(Math.round(s.v)) });
    return () => a.pause();
  }, [text, play]);
  return (
    <span aria-label={text}>
      <span aria-hidden>{text.slice(0, n)}</span>
      <span aria-hidden className={cn("fq-caret", n >= text.length && "opacity-0")} />
    </span>
  );
}

/**
 * Modal "kartu kosong": pengunjung menulis pertanyaan yang belum ada di lemari, memilih laci,
 * dan langsung melihat meja mana yang menjawab (dari papan sambung halaman Kontak). Tidak ada backend:
 * kartu disalin ke papan klip, lalu toast menawarkan lompat ke formulir surat di /kontak.
 * Desktop = modal, ponsel = lembar bawah.
 */
export function AskModal() {
  const { ask, setAsk, drawers, desks, settings, copy: { ask: copy, catalog, feedback } } = useFaq();
  const toast = useToast();
  const ids = useId();
  const area = useRef(null);
  const restoreFocus = useRef(null);
  const [text, setText] = useState("");
  const [drawer, setDrawer] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const isOpen = Boolean(ask);

  useEffect(() => {
    if (!ask) return;
    setText((ask.q ?? "").slice(0, ASK_MAX));
    setDrawer(ask.drawer ?? drawers[0]?.key ?? "");
    setError("");
  }, [ask, drawers]);

  const d = drawers.find((x) => x.key === drawer) ?? drawers[0];
  const key = d?.desk || settings.defaultDesk;
  const desk = desks.find((item) => item.key === key);
  const missingDesk = key && !desk;
  const name = (!missingDesk && d?.contactName) || ((!d?.desk || missingDesk) && settings.contactName) || desk?.name || copy.generalDesk;
  const handles = (!missingDesk && d?.contactDescription) || ((!d?.desk || missingDesk) && settings.contactDescription) || desk?.handles;
  const href = missingDesk ? "/kontak" : d?.contactHref || settings.contactHref;
  const left = ASK_MAX - text.length;

  const submit = async (e) => {
    e.preventDefault();
    if (pending) return;
    const q = text.trim();
    if (q.length < ASK_MIN) {
      setError(faqPhrase(copy.minError, { min: ASK_MIN }));
      area.current?.focus();
      return;
    }
    const card = faqPhrase(copy.template, { desk: name, topic: d?.label ?? copy.generalTopic, question: q });
    setPending(true);
    const copied = await copyText(card);
    setPending(false);
    if (copied) {
      setAsk(null);
      toast.success(copy.successTitle, {
        description: faqPhrase(copy.successBody, { desk: name }),
        closeLabel: feedback.toastClose,
        duration: 7000,
        action: href ? { label: copy.forward, onClick: () => location.assign(href) } : undefined,
      });
    } else {
      toast.error(copy.errorTitle, { description: copy.errorBody, closeLabel: feedback.toastClose });
    }
  };

  return (
    <ResponsiveDialog open={isOpen} onOpenChange={(v) => !v && setAsk(null)} className="max-w-[560px] bg-cream"
      closeLabel={copy.close} compactCloseLabel={copy.closeMobile} aria-describedby={copy.description ? `${ids}-d` : undefined}
      onOpenAutoFocus={() => {
        const cardHead = ask?.originSlug && document.getElementById(`${cardId(ask.originSlug)}-q`);
        restoreFocus.current = cardHead || document.activeElement;
      }} onCloseAutoFocus={(event) => {
        if (restoreFocus.current?.isConnected) {
          event.preventDefault();
          restoreFocus.current.focus({ preventScroll: true });
        }
      }}>
      <form onSubmit={submit} className="p-4 sm:p-6">
        <div className="fq-blank-card">
          <div className="flex items-start justify-between gap-4">
            <span className="fq-callno tabular">{[catalog.cardPrefix, d?.code, "—"].filter(Boolean).join("·")}</span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-text/45">{copy.badge}</span>
          </div>
          <DialogTitle className="mt-3 font-serif text-[1.7rem] leading-tight text-navy">
            <Typed text={copy.title} play={isOpen} />
          </DialogTitle>
          {copy.description && <DialogDescription id={`${ids}-d`} className="mt-1 text-[14.5px] text-text/60">{copy.description}</DialogDescription>}

          <label htmlFor={`${ids}-q`} className="sr-only">{copy.label}</label>
          <textarea
            ref={area}
            id={`${ids}-q`}
            value={text}
            maxLength={ASK_MAX}
            rows={4}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError("");
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={`${ids}-e ${ids}-c`}
            placeholder={copy.placeholder}
            className="fq-lined mt-5 w-full resize-none bg-transparent font-serif text-[17px] leading-[32px] text-navy outline-none placeholder:text-text/35"
          />
          <div className="mt-1 flex items-center justify-between gap-3 text-[12.5px]">
            <span id={`${ids}-e`} role="alert" className="text-maroon">{error}</span>
            <span id={`${ids}-c`} className={cn("tabular", left < 40 ? "text-maroon" : "text-text/45")}>{faqPhrase(copy.remaining, { count: left })}</span>
          </div>

          {drawers.length > 0 && <fieldset className="mt-5">
            <legend className="text-[13px] font-semibold text-navy">{copy.topic}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {drawers.map((x) => (
                <label key={x.key} className={cn("fq-chip cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-maroon", d?.key === x.key && "is-on")}>
                  <input type="radio" name={`${ids}-topic`} value={x.key} checked={d?.key === x.key} onChange={() => setDrawer(x.key)} className="sr-only" />
                  {x.label}
                </label>
              ))}
            </div>
          </fieldset>}

          {(copy.destination || handles) && <p key={d?.key ?? desk?.key} className="mt-5 border-t border-dashed border-navy/20 pt-4 text-[14.5px] text-text/70 animate-in fade-in-0 slide-in-from-bottom-1">
            {faqPhraseParts(copy.destination, { desk: <strong key="desk" className="font-semibold text-navy">{name}</strong> })}
            {handles && <span className="block text-[13px] text-text/50">{handles}</span>}
          </p>}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-x-6 gap-y-3">
          {copy.cancel && <button type="button" onClick={() => setAsk(null)} className="text-[15px] font-semibold text-navy">
            <span className="u-gold">{copy.cancel}</span>
          </button>}
          <button
            type="submit"
            disabled={pending}
            aria-busy={pending}
            className="inline-flex h-12 items-center rounded-md bg-maroon px-6 text-[15px] font-semibold text-white transition-[background-color,transform] duration-300 hover:bg-maroon-deep active:scale-[0.98] disabled:opacity-60"
          >
            {copy.submit}
          </button>
        </div>
      </form>
    </ResponsiveDialog>
  );
}
