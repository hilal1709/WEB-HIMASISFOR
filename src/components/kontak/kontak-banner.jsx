"use client";
import { useEffect, useState } from "react";
import { BANNER_KEY } from "@/lib/kontak-content";
import { fillKontak } from "@/lib/kontak-cms/copy";
import { Banner } from "@/components/ui/banner";
import { useKontak } from "./kontak-provider";

export function KontakBanner({ className }) {
  const { hasChannel, office, banner, preview, copy: { banner: text } } = useKontak();
  const key = `${BANNER_KEY}:${text.title}:${text.body}`;
  const [dismissed, setDismissed] = useState(null);

  useEffect(() => {
    try {
      if (!preview && sessionStorage.getItem(key) === "1") setDismissed(key);
    } catch {}
  }, [key, preview]);

  if (banner.mode === "off" || (banner.mode === "missing" && hasChannel) || (banner.dismissible && dismissed === key)) return null;
  if (!text.title && !text.body) return null;

  const dismiss = () => {
    setDismissed(key);
    try {
      if (!preview) sessionStorage.setItem(key, "1");
    } catch {}
  };

  return (
    <div className={className} data-aos={preview ? undefined : "fade-up"}>
      <Banner key={key} variant="brand" dismissible={banner.dismissible} onDismiss={dismiss} dismissLabel={text.dismiss} title={text.title}>
        {fillKontak(text.body, { office: [office.room, office.building].filter(Boolean).join(", "), room: office.room, building: office.building })}
      </Banner>
    </div>
  );
}
