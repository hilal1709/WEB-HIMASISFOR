"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Cover } from "@/components/berita/cover";
import { MAX_WARTA_IMAGE } from "@/lib/warta-config";

export const control = "w-full rounded-md border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none transition-colors placeholder:text-navy/55 focus:border-maroon focus:ring-2 focus:ring-maroon/15 disabled:opacity-65";

export function Field({ label, hint, error, children }) {
  const id = useId();
  return <div className="min-w-0 space-y-1.5">
    <label htmlFor={id} className="block text-sm font-semibold text-navy">{label}</label>
    {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": error || hint ? `${id}-help` : undefined })}
    {(error || hint) && <p id={`${id}-help`} className={`text-xs leading-relaxed ${error ? "text-maroon" : "text-navy/70"}`}>{error || hint}</p>}
  </div>;
}

export function TextField({ value, onChange, multiline, type = "text", maxLength, ...props }) {
  return <Field {...props}>{(attrs) => {
    const common = { ...attrs, value, onChange: (event) => onChange(event.target.value), maxLength, className: control };
    return multiline ? <textarea {...common} rows={multiline === true ? 3 : multiline} /> : <Input {...common} type={type} />;
  }}</Field>;
}

export function Toggle({ label, checked, onChange }) {
  return <label className="flex w-fit items-center gap-2.5 text-sm font-medium text-navy">
    <input type="checkbox" className="size-4 accent-maroon" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    {label}
  </label>;
}

export function SelectField({ value, options, onChange, ...props }) {
  return <Field {...props}>{(attrs) => <select {...attrs} value={value} onChange={(event) => onChange(event.target.value)} className={control}>
    {options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
  </select>}</Field>;
}

export function useWartaImageUpload(onUploading) {
  const request = useRef(null);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState("");
  const notify = useRef(onUploading);
  notify.current = onUploading;
  useEffect(() => () => {
    if (request.current) {
      request.current.abort();
      notify.current?.(false);
    }
  }, []);

  async function upload(file, onSuccess) {
    if (!file) return;
    setFailure("");
    if (file.size > MAX_WARTA_IMAGE) {
      setFailure("Ukuran gambar maksimal 4 MB.");
      return;
    }
    const body = new FormData();
    body.append("file", file);
    const abort = new AbortController();
    request.current = abort;
    setPending(true);
    onUploading?.(true);
    try {
      const response = await fetch("/api/warta/media", { method: "POST", body, signal: abort.signal });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Gambar gagal diunggah.");
      onSuccess(result.url);
    } catch (cause) {
      if (!abort.signal.aborted) setFailure(cause.message);
    } finally {
      if (!abort.signal.aborted) {
        request.current = null;
        setPending(false);
        notify.current?.(false);
      }
    }
  }

  return { upload, pending, failure, setFailure };
}

export function MediaField({ label, value, onChange, error, preview = true, onUploading }) {
  const id = useId();
  const { upload, pending, failure } = useWartaImageUpload(onUploading);

  return <div className="space-y-2.5">
    {preview && value && <Cover src={value} className="aspect-[16/9] rounded-md border border-line" />}
    <TextField label={label} value={value} error={error} onChange={onChange} />
    <div className="flex flex-wrap items-center gap-3">
      <input id={id} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; upload(file, onChange); }} className="peer sr-only" disabled={pending} />
      <label htmlFor={id} className="cursor-pointer rounded-md border border-navy/20 bg-white px-3 py-2 text-xs font-semibold text-navy peer-focus-visible:ring-2 peer-focus-visible:ring-maroon/60 peer-disabled:opacity-60">
        {pending ? "Mengunggah…" : "Unggah gambar"}
      </label>
      <span className="text-xs text-navy/65">JPG, PNG, WebP · Maks. 4 MB</span>
    </div>
    {failure && <p role="alert" className="text-xs text-maroon">{failure}</p>}
  </div>;
}
