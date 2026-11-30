"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const newId = () => crypto.randomUUID();
export const makeSlug = (value) => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70).replace(/-$/, "");
export const selectClass = "min-h-10 w-full rounded-md border border-navy/20 bg-white px-3 text-sm text-navy outline-none focus-visible:ring-2 focus-visible:ring-maroon/40 disabled:opacity-50";

function ImageUpload({ label, value, onChange }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const currentChange = useRef(onChange);
  const request = useRef(null);
  currentChange.current = onChange;
  useEffect(() => () => request.current?.abort(), []);

  async function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(file.name)) {
      setError("Pilih foto PNG, JPG, WebP, GIF, SVG, atau AVIF.");
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setUploading(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("folder", "uploads/bootcamp");
      const response = await fetch("/api/upload", { method: "POST", body: form, signal: controller.signal });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Unggah foto gagal.");
      currentChange.current(result.url);
    } catch (error) {
      if (!controller.signal.aborted) setError(error.message || "Unggah foto gagal.");
    } finally {
      if (!controller.signal.aborted) setUploading(false);
    }
  }

  return <div className="min-w-0 space-y-1.5">
    <label className="block space-y-1.5 text-sm font-semibold text-navy">
      <span className="block">{label}</span>
      <input type="file" accept=".png,.jpg,.jpeg,.webp,.gif,.svg,.avif" disabled={uploading} onChange={upload}
        className="block w-full text-sm text-navy file:mr-3 file:rounded-md file:border file:border-navy/20 file:bg-white file:px-3 file:py-2 file:font-semibold file:text-navy hover:file:border-maroon focus-visible:outline-2 focus-visible:outline-maroon disabled:opacity-50" />
    </label>
    {uploading && <p className="text-xs text-navy/70" role="status">Mengunggah foto…</p>}
    {error && <p className="text-xs text-maroon" role="alert">{error}</p>}
    {value && <div className="flex items-end gap-3 pt-1">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={value} alt="Pratinjau foto mentor" className="h-24 w-20 rounded-md border border-line object-cover object-top" />
      <Button type="button" size="sm" variant="outline-navy" disabled={uploading} onClick={() => { setError(""); onChange(""); }}>Hapus foto</Button>
    </div>}
  </div>;
}

export function Field({ label, value, onChange, type = "text", options, disabled, hint }) {
  const copy = <span className="block text-sm font-semibold text-navy">{label}</span>;
  if (type === "image") return <ImageUpload label={label} value={value} onChange={onChange} />;
  if (type === "bool") return <label className="flex min-h-10 items-center gap-3 text-sm font-semibold text-navy">
    <input type="checkbox" className="size-4 accent-maroon" checked={Boolean(value)} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />{label}
  </label>;
  const input = { value: value ?? "", disabled, onChange: (event) => onChange(event.target.value) };
  return <label className={cn("block min-w-0 space-y-1.5", type === "area" && "sm:col-span-2")}>
    {copy}
    {options ? <select {...input} className={selectClass}>
      {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
    </select> : type === "area" ? <Textarea {...input} rows={3} className="min-h-20 bg-white leading-relaxed" /> : <Input {...input} type={type} className="bg-white" />}
    {hint && <span className="block text-xs leading-relaxed text-navy/70">{hint}</span>}
  </label>;
}

export function Fields({ object, onChange, fields }) {
  return <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
    {fields.map(([key, label, type, options, disabled, hint]) => <Field key={key} label={label} value={object[key]} type={type} options={options}
      disabled={disabled} hint={hint} onChange={(value) => onChange({ ...object, [key]: value })} />)}
  </div>;
}

export function ordered(list, index, delta) {
  const modified = [...list];
  const [item] = modified.splice(index, 1);
  modified.splice(index + delta, 0, item);
  return modified;
}

export function RowActions({ label, index, total, onMove, onRemove, onDuplicate }) {
  return <div className="flex flex-wrap gap-1.5">
    {onMove && <>
      <Button variant="outline-navy" size="sm" disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Naikkan ${label}`}>Naik</Button>
      <Button variant="outline-navy" size="sm" disabled={index === total - 1} onClick={() => onMove(1)} aria-label={`Turunkan ${label}`}>Turun</Button>
    </>}
    {onDuplicate && <Button variant="ghost" size="sm" onClick={onDuplicate} aria-label={`Duplikat ${label}`}>Duplikat</Button>}
    {onRemove && <Button variant="ghost" className="text-maroon" size="sm" onClick={onRemove} aria-label={`Hapus ${label}`}>Hapus</Button>}
  </div>;
}

export function RecordList({ title, itemLabel, records, onChange, create, children }) {
  return <section className="space-y-4 border-t border-line pt-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="font-serif text-xl text-navy">{title}</h3>
      <Button size="sm" variant="outline-navy" onClick={() => onChange([...records, create()])}>Tambah {itemLabel}</Button>
    </div>
    {records.map((record, index) => <div key={record.id || record.key || record.slug || index} className="space-y-3 border-b border-line pb-4">
      {children(record, (value) => onChange(records.map((entry, place) => place === index ? value : entry)), index)}
      <RowActions label={`${itemLabel} ${index + 1}`} index={index} total={records.length} onMove={(delta) => onChange(ordered(records, index, delta))}
        onRemove={() => onChange(records.filter((_, position) => position !== index))} />
    </div>)}
  </section>;
}
