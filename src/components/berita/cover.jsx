"use client";
import Image from "next/image";
import { useState } from "react";
import { Skeleton } from "@/components/ui/loader";
import { cn } from "@/lib/utils";
import { safeWartaImage, wartaMediaId } from "@/lib/warta-config";

/**
 * Foto sampul Warta. Lokal → next/image; URL luar → <img>. Skeleton sampai termuat.
 * Tanpa sampul → bidang cream bergaris kolom koran (bukan ikon).
 */
export function Cover({ src, alt = "", sizes = "100vw", priority, className, imgClassName, ...props }) {
  const [loaded, setLoaded] = useState("");
  const [failed, setFailed] = useState("");
  const usable = safeWartaImage(src) && failed !== src;
  const done = () => setLoaded(src);
  const error = () => setFailed(src);
  return (
    <div className={cn("relative overflow-hidden bg-cream-2", className)} {...props}>
      {usable ? (
        <>
          {loaded !== src && <Skeleton className="absolute inset-0 rounded-none bg-cream-2" />}
          {/^https?:\/\//i.test(src) || wartaMediaId(src) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} onLoad={done} onError={error} className={cn("absolute inset-0 size-full object-cover", imgClassName)} />
          ) : (
            <Image src={src} alt={alt} fill sizes={sizes} priority={priority} onLoad={done} onError={error} className={cn("object-cover", imgClassName)} />
          )}
        </>
      ) : (
        <svg aria-hidden viewBox="0 0 120 80" preserveAspectRatio="none" className="absolute inset-0 size-full text-navy/15">
          <rect x="10" y="10" width="100" height="10" fill="var(--maroon)" opacity="0.5" />
          {[30, 40, 50, 60].map((y) => (
            <path key={y} d={`M10 ${y}h46M64 ${y}h46`} stroke="currentColor" strokeWidth="3" />
          ))}
        </svg>
      )}
    </div>
  );
}
