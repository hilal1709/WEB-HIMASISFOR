"use client";
import { useEffect, useState } from "react";
import { BANNER_KEY } from "@/lib/berita-content";
import { Banner } from "@/components/ui/banner";
import { Container } from "@/components/home/shared";
import { useWarta } from "./warta-provider";

/** Ajakan mengirim liputan ke redaksi. Ditutup → hilang selama sesi. */
export function WartaBanner() {
  const { config, preview } = useWarta();
  const { banner } = config;
  const key = `${BANNER_KEY}:${banner.title}:${banner.body}:${banner.href}:${banner.label}`;
  const [dismissed, setDismissed] = useState("");
  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem(BANNER_KEY) ?? "");
    } catch {}
  }, []);
  if ((!preview && banner.dismissible && dismissed === key) || (!banner.title && !banner.body && !banner.href)) return null;
  return (
    <Container className="mt-2">
      <div data-aos="fade-up">
        <Banner
          key={key}
          variant="brand"
          dismissible={banner.dismissible}
          dismissLabel={banner.close}
          onDismiss={() => {
            setDismissed(key);
            if (!preview) {
              try { sessionStorage.setItem(BANNER_KEY, key); } catch {}
            }
          }}
          title={banner.title}
          action={banner.href && (
            <a href={banner.href} className="inline-flex h-9 items-center rounded-md bg-gold px-3.5 text-sm font-semibold text-navy transition-colors hover:bg-gold-soft">
              {banner.label}
            </a>
          )}
        >
          {banner.body}
        </Banner>
      </div>
    </Container>
  );
}
