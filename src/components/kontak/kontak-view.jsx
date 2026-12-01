"use client";

import { Fragment } from "react";
import { HeadingStyle } from "@/components/home/shared";
import { KontakProvider } from "./kontak-provider";
import { PostcardHero } from "./postcard-hero";
import { Switchboard } from "./switchboard";
import { LetterForm } from "./letter-form";
import { AddressMap } from "./address-map";
import { StampSheet } from "./stamp-sheet";

const SECTIONS = {
  hero: PostcardHero,
  "papan-sambung": Switchboard,
  surat: LetterForm,
  lokasi: AddressMap,
  "media-sosial": StampSheet,
};

export function KontakView({ data, preview = false, decorate }) {
  return (
    <KontakProvider data={data} preview={preview} canvas={Boolean(decorate)}>
      <HeadingStyle value="postmark">
        <div onClickCapture={preview ? (event) => {
          if (event.target.closest?.("a[href]")) event.preventDefault();
        } : undefined}>
          {!decorate && !data.show.hero && <h1 className="sr-only">{data.copy.seo.title}</h1>}
          {!decorate && ["papan-sambung", "surat", "lokasi"].filter((key) => !data.show[key]).map((key) => (
            <span key={key} id={key} className="block scroll-mt-24" />
          ))}
          {data.layout.map((block, index) => {
            const Section = SECTIONS[block.key];
            const content = !block.hidden && <Section />;
            return <Fragment key={block.key}>{decorate ? decorate(block, index, content) : content}</Fragment>;
          })}
        </div>
      </HeadingStyle>
    </KontakProvider>
  );
}
