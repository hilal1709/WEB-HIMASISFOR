"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WARTA_MEDIA_PATH, wartaText } from "@/lib/warta-config";
import { IMAGE_DESCRIPTION, insertWartaImage } from "@/lib/warta-image";
import { dateInputWib, parseInputWib } from "@/lib/warta-items";
import { readMinutes, slugify } from "@/lib/berita-content";
import { Prose } from "@/components/berita/prose";
import { WartaCopyProvider } from "@/components/berita/warta-copy";
import { Field, MediaField, SelectField, TextField, Toggle, control, useWartaImageUpload } from "./fields";

export function ItemEditor({ kind, value, onChange, config, errors, onUploading }) {
  const [slugTouched, setSlugTouched] = useState(Boolean(value.slug));
  const [preview, setPreview] = useState(false);
  const categoryId = useId();
  const imageId = useId();
  const textarea = useRef(null);
  const selection = useRef(null);
  const { upload, pending: imagePending, failure: imageFailure, setFailure: setImageFailure } = useWartaImageUpload(onUploading);
  const agenda = kind === "agenda";
  const set = (key) => (next) => onChange((previous) => ({ ...previous, [key]: next }));
  const edit = (key) => (next) => onChange((previous) => ({ ...previous, editorial: { ...previous.editorial, [key]: next } }));
  const date = (key, label) => <TextField label={label} type="datetime-local" value={dateInputWib(value[key])} onChange={(next) => set(key)(parseInputWib(next))} error={errors[key]} />;
  const input = (key, label, options = {}) => <TextField label={label} value={value[key]} onChange={set(key)} error={errors[key]} {...options} />;

  useEffect(() => {
    if (imagePending || selection.current === null || !textarea.current) return;
    textarea.current.focus();
    textarea.current.setSelectionRange(selection.current, selection.current + IMAGE_DESCRIPTION.length);
    selection.current = null;
  }, [imagePending, value.content]);

  function uploadImage(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const position = textarea.current?.selectionEnd ?? value.content.length;
    if (!insertWartaImage(value.content, position, WARTA_MEDIA_PATH + "0".repeat(36))) {
      setImageFailure("Naskah terlalu panjang untuk menambahkan foto.");
      return;
    }
    upload(file, (url) => {
      const next = insertWartaImage(value.content, position, url);
      if (!next) throw new Error("Naskah terlalu panjang untuk menambahkan foto.");
      selection.current = next.selection;
      set("content")(next.content);
    });
  }

  return <div className="grid gap-x-12 gap-y-10 xl:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]">
    <div className="space-y-7">
      <Field label="Judul" error={errors.title}>{(attrs) => (
        <input {...attrs} value={value.title} maxLength={200}
          onChange={(event) => {
            const title = event.target.value;
            onChange((previous) => ({ ...previous, title, slug: slugTouched ? previous.slug : slugify(title) }));
          }}
          className={`${control} border-x-0 border-t-0 rounded-none px-1 py-3 font-serif text-2xl sm:text-3xl`}
        />
      )}</Field>
      {input(agenda ? "summary" : "excerpt", "Ringkasan", { multiline: true, maxLength: 400 })}
      <section className="border-t border-line pt-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-navy">{agenda ? "Keterangan acara" : "Naskah"}</h2>
          {!agenda && <div className="flex flex-wrap items-center gap-3">
            {value.content && <span className="text-xs text-navy/65">{wartaText(config.reader.minutes, { jumlah: readMinutes(value.content) })}</span>}
            {!preview && <><input id={imageId} type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadImage} className="peer sr-only" disabled={imagePending} />
              <label htmlFor={imageId} className="cursor-pointer rounded-md border border-navy/20 bg-white px-3 py-2 text-xs font-semibold text-navy hover:border-navy/40 peer-focus-visible:ring-2 peer-focus-visible:ring-maroon/60 peer-disabled:opacity-60">{imagePending ? "Mengunggah…" : "Unggah foto naskah"}</label></>}
            <Button size="sm" variant="outline-navy" type="button" onClick={() => setPreview(!preview)} disabled={imagePending} aria-pressed={preview}>{preview ? "Kembali menyunting" : "Lihat format"}</Button>
          </div>}
        </div>
        {!agenda && preview
          ? <WartaCopyProvider value={config}><div className="min-h-56 rounded-md border border-line bg-white p-5"><Prose content={value.content} /></div></WartaCopyProvider>
          : <textarea ref={textarea} aria-label={agenda ? "Keterangan acara" : "Naskah Markdown"} aria-invalid={Boolean(errors.content)} disabled={imagePending}
            className={`${control} min-h-64 resize-y p-4 leading-relaxed ${agenda ? "" : "font-mono"}`}
            value={value.content} onChange={(event) => set("content")(event.target.value)} maxLength={agenda ? 20000 : 60000} />}
        {errors.content && <p role="alert" className="mt-2 text-sm text-maroon">{errors.content}</p>}
        {imageFailure && <p role="alert" className="mt-2 text-sm text-maroon">{imageFailure}</p>}
        {imagePending && <p role="status" className="mt-2 text-xs text-navy/70">Mengunggah foto naskah…</p>}
        {!agenda && !preview && <p className="mt-2 text-xs text-navy/70">Letakkan kursor pada posisi foto, lalu unggah. JPG, PNG, WebP · maks. 4 MB. Ganti “Deskripsi foto” dengan isi foto.</p>}
        {!agenda && !preview && <p className="mt-2 text-xs text-navy/70">Markdown mendukung judul, daftar, kutipan, tautan, dan gambar.</p>}
      </section>
    </div>

    <aside aria-label="Metadata" className="min-w-0 space-y-5 border-t border-line pt-5 xl:border-l xl:border-t-0 xl:pl-7 xl:pt-0">
      <MediaField label="Alamat sampul" value={value.cover} onChange={set("cover")} error={errors.cover} onUploading={onUploading} />
      <TextField label="Alt text sampul" value={value.editorial.coverAlt} onChange={edit("coverAlt")} maxLength={180} />
      <TextField label="Slug" value={value.slug} error={errors.slug} onChange={(next) => { setSlugTouched(true); set("slug")(next); }} maxLength={80} />
      <Field label="Kategori" error={errors.category}>{(attrs) => (
        <>
          <Input {...attrs} list={categoryId} value={value.category} onChange={(event) => set("category")(event.target.value)} className={control} maxLength={40} />
          <datalist id={categoryId}>{config.rubrics[kind].categories.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}</datalist>
          {value.category && config.rubrics[kind].categories.some((category) => category.key === value.category && category.label !== value.category) &&
            <p className="text-xs text-navy/65">{config.rubrics[kind].categories.find((category) => category.key === value.category).label}</p>}
        </>
      )}</Field>
      {agenda ? <>
        {date("startAt", "Mulai · WIB")}
        {date("endAt", "Selesai · WIB")}
        {input("place", "Lokasi atau platform", { maxLength: 160 })}
        <SelectField label="Mode acara" value={value.mode} onChange={set("mode")} options={Object.entries(config.agenda.modes)} />
        {input("link", "Tautan acara")}
        {input("registerUrl", "Tautan pendaftaran")}
      </> : <>
        {date("publishedAt", "Waktu terbit · WIB")}
        <Toggle label="Sertakan dalam sorotan otomatis" checked={value.featured} onChange={set("featured")} />
        {input("author", "Penulis", { maxLength: 120 })}
        {input("authorRole", "Peran penulis", { maxLength: 120 })}
        <details className="border-y border-line py-3">
          <summary className="cursor-pointer text-sm font-semibold text-navy">Foto penulis dan SEO</summary>
          <div className="mt-4 space-y-4">
            <MediaField label="Alamat foto penulis" value={value.editorial.authorPhoto} onChange={edit("authorPhoto")} error={errors.authorPhoto} onUploading={onUploading} preview={false} />
            <TextField label="Tautan profil penulis" value={value.editorial.authorLink} onChange={edit("authorLink")} error={errors.authorLink} />
            <TextField label="Judul SEO" value={value.editorial.seoTitle} onChange={edit("seoTitle")} maxLength={160} />
            <TextField label="Deskripsi SEO" value={value.editorial.seoDescription} onChange={edit("seoDescription")} multiline maxLength={300} />
          </div>
        </details>
      </>}
    </aside>
  </div>;
}
