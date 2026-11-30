"use client";
import { useEffect, useState } from "react";
import { BANNER_KEY } from "@/lib/layanan-content";
import { Banner } from "@/components/ui/banner";
import { useLayanan } from "./layanan-provider";
import { LayananSample } from "./layanan-copy";

/** Pengumuman layanan (CMS `notice`). Bila ditutup, tidak muncul lagi selama sesi. */
export function LayananBanner({ className }) {
  const { notice, openWizard, copy, services, preview } = useLayanan();
  const [show, setShow] = useState(false);
  const storageKey = notice ? [BANNER_KEY, notice.title, notice.body, notice.service, notice.href, notice.label].join(":") : "";

  useEffect(() => {
    let hidden = false;
    try {
      hidden = !preview && sessionStorage.getItem(storageKey) === "1";
    } catch {}
    setShow(!hidden);
  }, [preview, storageKey]);

  if (!show || !notice?.title) return null;
  const label = notice.label || copy.halaman.ajukan;
  const renderAction = (styles) => {
    if (notice.action === "link" && notice.href) return <a href={notice.href} className={styles}>{label}</a>;
    if (notice.action === "apply" && services.length) {
      return <button type="button" onClick={() => openWizard(notice.service ? { serviceKey: notice.service } : {})} className={styles}>{label}</button>;
    }
    return null;
  };

  return (
    <div className={className}>
      <div data-aos="fade-up">
        <Banner
          key={storageKey}
          variant="brand"
          dismissible
          dismissLabel={copy.katalog.tutupBanner}
          onDismiss={() => {
            if (preview) return;
            try {
              sessionStorage.setItem(storageKey, "1");
            } catch {}
          }}
          title={notice.title}
          action={renderAction("hidden h-10 items-center rounded-md bg-gold px-4 text-sm font-semibold text-navy transition-[background-color,transform] duration-300 hover:bg-gold-soft active:scale-[0.97] sm:inline-flex")}
        >
          {notice.body && <span>{notice.body}</span>}
          {renderAction("mt-2 block text-[13px] font-semibold text-gold-soft underline decoration-gold/50 underline-offset-4 sm:hidden")}
          {notice.sample && <LayananSample tone="dark" className="mt-2" />}
        </Banner>
      </div>
    </div>
  );
}
