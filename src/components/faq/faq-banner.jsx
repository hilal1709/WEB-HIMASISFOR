"use client";
import { useEffect, useState } from "react";
import { BANNER_KEY } from "@/lib/faq-content";
import { Banner } from "@/components/ui/banner";
import { useFaq } from "./faq-provider";

export function FaqBanner({ className }) {
  const { cards, banner, preview, copy: { banner: copy } } = useFaq();
  const signature = JSON.stringify([copy, banner]);
  const [checked, setChecked] = useState(null);
  const [dismissed, setDismissed] = useState(null);

  useEffect(() => {
    try {
      if (!preview) setDismissed(sessionStorage.getItem(BANNER_KEY));
    } catch {}
    setChecked(signature);
  }, [preview, signature]);

  if (checked !== signature || dismissed === signature || banner.mode === "off" || (!copy.title && !copy.body)) return null;
  if (banner.mode === "sample" && !cards.some(({ sample }) => sample)) return null;

  const dismiss = () => {
    setDismissed(signature);
    if (!preview) {
      try { sessionStorage.setItem(BANNER_KEY, signature); } catch {}
    }
  };

  return (
    <div className={className}>
      <div data-aos="fade-up">
        <Banner key={signature} variant="brand" dismissible={banner.dismissible} dismissLabel={copy.dismiss} onDismiss={dismiss} title={copy.title}>
          {copy.body && <span>{copy.body}</span>}
          {banner.action && <a href={banner.action.href} className="mt-1 block break-words underline underline-offset-4">{banner.action.label}</a>}
        </Banner>
      </div>
    </div>
  );
}
