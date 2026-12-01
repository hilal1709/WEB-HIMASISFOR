"use client";
import { useEffect, useState } from "react";
import { Container, PlaceholderTag, SectionHeader } from "@/components/home/shared";
import { LordIcon } from "@/components/media/lord-icon";
import { Skeleton } from "@/components/ui/loader";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { useKontak } from "./kontak-provider";
import { Postmark } from "./postmark";

/**
 * "Alamat pos": peta Google tertanam selebar layar (diredam agar senada cream) dengan kartu alamat bergaya
 * amplop di atasnya. Peta dimuat lambat dengan kerangka shimmer.
 */
export function AddressMap() {
  const { office, assets, settings, preview, copy: { office: text, letter, stamp, toast: messages } } = useKontak();
  const toast = useToast();
  const [loaded, setLoaded] = useState("");
  const [mounted, setMounted] = useState(false);
  const ready = loaded === office.embed;

  useEffect(() => {
    setMounted(true);
    if (!office.embed) return;
    const t = setTimeout(() => setLoaded(office.embed), 5000);
    return () => clearTimeout(t);
  }, [office.embed]);

  const copy = async () => {
    try {
      if (!preview) await navigator.clipboard.writeText([letter.institution, office.address].filter(Boolean).join("\n"));
      toast.success(messages.addressSuccess, { description: messages.addressBody, closeLabel: messages.close });
    } catch {
      toast.error(messages.addressError, { closeLabel: messages.close });
    }
  };

  return (
    <section id="lokasi" className="scroll-mt-24 pt-16 md:pt-24">
      <Container>
        <SectionHeader title={[text.title, text.accent, text.tail]} body={text.intro} animate={!preview} />
      </Container>

      <div className="relative mt-10 md:mt-14">
        {office.embed && <div className="relative h-[460px] overflow-hidden md:h-[560px]">
          {!ready && <Skeleton className="absolute inset-0 rounded-none bg-cream-2" />}
          {/* dirender setelah hidrasi agar onLoad tidak terlewat; batas waktu 5 dtk bila event tak datang */}
          {mounted && (
            <iframe
              key={office.embed}
              title={text.mapLabel}
              src={office.embed}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              onLoad={() => setLoaded(office.embed)}
              tabIndex={preview ? -1 : undefined}
              className={cn("kt-map size-full border-0 transition-opacity duration-700 motion-reduce:transition-none", ready ? "opacity-100" : "opacity-0", preview && "pointer-events-none")}
            />
          )}
        </div>}

        {/* kartu alamat bergaya amplop */}
        <Container className={cn("relative", office.embed && "-mt-36 md:absolute md:inset-x-0 md:bottom-10 md:mt-0")}>
          <div data-aos={preview ? undefined : "fade-up"} className="relative max-w-[440px] overflow-hidden rounded-[6px] border border-line bg-white p-6 shadow-[0_30px_60px_-30px_rgb(20_33_61/0.55)] md:p-7">
            <span aria-hidden className="kt-airmail absolute inset-x-0 top-0 h-1.5" />
            {settings.showPostmark && <span aria-hidden className="absolute -bottom-7 -right-7">
              <Postmark className="size-24 opacity-30" text={stamp.ring} center={stamp.office} />
            </span>}
            <div className="kt-loc flex items-start gap-3">
              {assets.location && <LordIcon name={assets.location} size={30} trigger="hover" target=".kt-loc" colors="primary:#14213d,secondary:#6e1423" />}
              <div>
                <p className="font-serif text-[19px] leading-snug text-navy">{office.room}</p>
                <p className="text-[14px] text-text/60">{office.building}</p>
                {office.sample && text.sample && <PlaceholderTag className="mt-2">{text.sample}</PlaceholderTag>}
              </div>
            </div>
            {office.address && <address className="mt-4 border-t border-dashed border-navy/15 pt-4 text-[14.5px] not-italic leading-relaxed text-text/75">{office.address}</address>}
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
              {office.directions && text.directions && <a href={office.directions} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-md bg-maroon px-5 text-[14.5px] font-semibold text-white transition-[background-color,transform] duration-300 hover:bg-maroon-deep active:scale-[0.97]">
                {text.directions}
              </a>}
              {office.address && text.copy && <button type="button" onClick={copy} className="u-gold text-[14.5px] font-semibold text-navy">
                {text.copy}
              </button>}
            </div>
          </div>
        </Container>
      </div>
    </section>
  );
}
