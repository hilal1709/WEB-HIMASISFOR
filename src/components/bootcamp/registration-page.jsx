"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { animate } from "animejs";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { LordIcon } from "@/components/media/lord-icon";
import { LottieIllustration } from "@/components/media/lottie-illustration";
import { prefersReducedMotion } from "@/lib/motion";
import { MAX_FILES, MAX_UPLOAD_BYTES, validateAnswer, visibleForm } from "@/lib/bootcamp-cms/form";

const fieldClass = "min-h-11 w-full rounded-md border border-navy/20 bg-white px-3 text-sm text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maroon";

export function RegistrationQuestion({ field, value, files, error, onValue, onFiles, form }) {
  const id = `question-${field.id}`;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const group = ["radio", "multiselect", "checkbox"].includes(field.type);
  const label = <>{field.label}{field.required && <span aria-hidden className="ml-1 text-maroon">*</span>}</>;
  const accessibility = {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": [field.hint || field.type === "file" ? hintId : "", error ? errorId : ""].filter(Boolean).join(" ") || undefined,
  };
  const binding = { id, ...accessibility, value: value ?? "", required: field.required, onChange: (event) => onValue(field.id, event.target.value) };
  const choice = (option, checked, change) => <label key={option.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-line bg-white px-3 py-2 text-sm hover:border-maroon/40">
    <input {...accessibility} type={field.type === "radio" ? "radio" : "checkbox"} name={id} value={option.id} className="size-4 shrink-0 accent-maroon" checked={checked} onChange={change} />{option.label}
  </label>;
  const control = () => {
    switch (field.type) {
      case "textarea": return <Textarea {...binding} rows={4} />;
      case "select": return <select {...binding} className={fieldClass}><option value="">{form.choose}</option>{field.options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</select>;
      case "radio": return field.options.map((option) => choice(option, value === option.id, () => onValue(field.id, option.id)));
      case "multiselect": {
        const selected = Array.isArray(value) ? value : [];
        return field.options.map((option) => choice(option, selected.includes(option.id), (event) => onValue(field.id, event.target.checked ? [...selected, option.id] : selected.filter((item) => item !== option.id))));
      }
      case "checkbox": return <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-line bg-white px-3 py-2 text-sm">
        <input {...accessibility} type="checkbox" name={id} className="size-4 accent-maroon" checked={Boolean(value)} required={field.required} onChange={(event) => onValue(field.id, event.target.checked)} />{label}
      </label>;
      case "file": return <>
        <input id={id} {...accessibility} type="file" className={fieldClass + " h-auto py-2.5 file:mr-3 file:rounded file:border-0 file:bg-cream file:px-2 file:py-1 file:text-navy"} accept=".pdf,.jpg,.jpeg,.png" multiple={field.multiple} onChange={(event) => {
          onFiles(field.id, Array.from(event.target.files || []));
          event.target.value = "";
        }} />
        {files.length > 0 && <ul className="divide-y divide-line text-sm">{files.map((file, index) => <li key={index} className="flex min-h-10 items-center justify-between gap-3 py-1.5">
          <span className="min-w-0 break-all">{file.name}</span>
          <Button type="button" variant="ghost" size="sm" onClick={() => onFiles(field.id, files.filter((_, i) => i !== index))} aria-label={`${form.removeFile ?? "Lepas"} ${file.name}`}>{form.removeFile ?? "Lepas"}</Button>
        </li>)}</ul>}
      </>;
      default: return <Input {...binding} type={field.type} step={field.type === "number" ? "any" : undefined} />;
    }
  };
  const hint = field.hint || field.type === "file" ? <p id={hintId} className="text-sm text-navy/75">{field.hint}{field.hint && field.type === "file" ? " " : ""}{field.type === "file" && form.fileHelp}</p> : null;
  const feedback = error && <p id={errorId} className="text-sm font-medium text-maroon">{error}</p>;
  return group ? (
    <fieldset className="space-y-2" {...accessibility}>
      {field.type !== "checkbox" && <legend className="mb-1 text-sm font-semibold text-navy">{label}</legend>}
      {hint}{control()}{feedback}
    </fieldset>
  ) : (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-navy">{label}</label>
      {hint}{control()}{feedback}
    </div>
  );
}

export function RegistrationPage({ program, kind, slug, backHref, preview = false }) {
  const { form } = program;
  const [values, setValues] = useState({});
  const [files, setFiles] = useState({});
  const [errors, setErrors] = useState({});
  const [sectionId, setSectionId] = useState("");
  const [status, setStatus] = useState("ready");
  const submissionKey = useRef("");
  const inFlight = useRef(false);
  const heading = useRef(null);
  const progress = useRef(null);
  const sections = visibleForm(form.sections, values);
  const index = Math.max(0, sections.findIndex((section) => section.id === sectionId));
  const section = sections[index];
  const focusHeading = () => requestAnimationFrame(() => heading.current?.focus());
  const step = (next) => { setSectionId(sections[next]?.id ?? ""); setErrors({}); focusHeading(); };

  useEffect(() => {
    if (!progress.current || prefersReducedMotion()) return;
    const animation = animate(progress.current, { opacity: [0.55, 1], duration: 260, ease: "outCubic" });
    return () => animation.pause();
  }, [index, sections.length]);

  function update(key, value) {
    const next = { ...values, [key]: value };
    const shown = new Set(visibleForm(form.sections, next).flatMap((part) => part.questions.map((question) => question.id)));
    setValues(Object.fromEntries(Object.entries(next).filter(([id]) => shown.has(id))));
    setFiles((all) => Object.fromEntries(Object.entries(all).filter(([id]) => shown.has(id))));
    setErrors((all) => ({ ...all, [key]: undefined }));
  }

  async function submit(event) {
    event.preventDefault();
    if (!section || inFlight.current) return;
    const nextErrors = Object.fromEntries(section.questions.map((field) => [field.id, validateAnswer(field, values[field.id], files[field.id])]).filter(([, message]) => message));
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); focusHeading(); return; }
    if (index < sections.length - 1) { step(index + 1); return; }
    const uploads = Object.values(files).flat();
    if (uploads.length > MAX_FILES || uploads.reduce((total, file) => total + file.size, 0) > MAX_UPLOAD_BYTES) {
      setErrors({ form: `Maksimal ${MAX_FILES} berkas. ${form.fileHelp}` });
      focusHeading();
      return;
    }
    if (preview) { setStatus("done"); focusHeading(); return; }
    const data = new FormData();
    submissionKey.current ||= crypto.randomUUID();
    for (const [key, value] of Object.entries({ programType: kind, programSlug: slug, formRevision: program.revision, submissionKey: submissionKey.current, answers: JSON.stringify(values) })) data.set(key, value);
    data.set("website", String(new FormData(event.currentTarget).get("website") || ""));
    for (const [key, entries] of Object.entries(files)) entries.forEach((file) => data.append(`documents_${key}`, file));
    inFlight.current = true;
    setStatus("sending");
    setErrors({});
    try {
      const response = await fetch("/api/course-registrations", { method: "POST", body: data });
      const result = await response.json().catch(() => null);
      if (response.ok && result?.success) {
        setStatus("done");
        setValues({});
        setFiles({});
      } else {
        setStatus(response.status === 409 ? "changed" : "ready");
        const invalid = result?.errors ?? { form: result?.error || (response.status === 413 ? form.fileHelp : "Pendaftaran gagal disimpan. Coba lagi.") };
        setErrors(invalid);
        const bad = sections.find((part) => part.questions.some((field) => invalid[field.id]));
        if (bad) setSectionId(bad.id);
      }
    } catch {
      setStatus("ready");
      setErrors({ form: "Koneksi terputus. Coba kirim kembali." });
    } finally {
      inFlight.current = false;
      focusHeading();
    }
  }

  const returnLink = backHref && <Link href={backHref} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-gold-soft underline-offset-4 hover:underline">{form.returnLabel}</Link>;
  const completed = status === "done";
  const active = program.mode === "form" && section && !completed;

  return (
    <main className="kampus grid min-h-dvh grid-rows-[auto_1fr] bg-cream text-navy lg:grid-cols-[minmax(17rem,0.8fr)_minmax(0,1.55fr)] lg:grid-rows-1">
      <aside className="@container relative bg-maroon px-6 py-6 text-white sm:px-10 lg:px-12 lg:py-10">
        <div className="mx-auto max-w-2xl lg:sticky lg:top-10">
          {returnLink}
          <div className="mt-5 border-t border-white/25 pt-6 lg:mt-16 lg:pt-10">
            <h1 className="max-w-[22ch] break-words font-serif text-[clamp(2.15rem,min(4.5vw,14cqi),4.4rem)] leading-[1.02]">{form.title || program.title}</h1>
            {form.title && form.title !== program.title && <p className="mt-3 max-w-[45ch] text-sm text-gold-soft">{program.title}</p>}
            {form.description && <p className="mt-4 max-w-[50ch] whitespace-pre-line text-sm leading-relaxed text-white/85">{form.description}</p>}
          </div>
          {active && sections.length > 1 && <div className="mt-8 max-w-sm">
            <p className="mb-2 text-xs font-semibold text-white/85">{form.step.replace("{current}", index + 1).replace("{total}", sections.length)}</p>
            <progress ref={progress} className="block h-2 w-full overflow-hidden rounded-full bg-white/20 [&::-moz-progress-bar]:bg-gold-soft [&::-webkit-progress-bar]:bg-white/20 [&::-webkit-progress-value]:bg-gold-soft" max={sections.length} value={index + 1} aria-label={form.step.replace("{current}", index + 1).replace("{total}", sections.length)} />
          </div>}
        </div>
      </aside>
      <div className="min-w-0 bg-cream px-5 py-9 sm:px-10 lg:px-14 lg:py-16">
        <div className="mx-auto max-w-2xl space-y-6">
          {preview && <Banner variant="info">Pengiriman di sini hanya simulasi.</Banner>}
          {completed ? <div className="max-w-lg border-t border-gold pt-8">
            <LottieIllustration src="/lottie/stamp.json" loop={false} className="size-24" />
            <h2 ref={heading} tabIndex={-1} className="mt-5 whitespace-pre-line font-serif text-3xl">{form.success}</h2>
            {preview && <Button className="mt-5" variant="outline-navy" onClick={() => { setValues({}); setFiles({}); setSectionId(""); setErrors({}); setStatus("ready"); }}>Ulangi simulasi</Button>}
          </div> : active ? <form onSubmit={submit} noValidate className="space-y-7" aria-busy={status === "sending"}>
            <div className="border-b border-line pb-4">
              <h2 ref={heading} tabIndex={-1} className={section.title ? "font-serif text-3xl" : "sr-only"}>{section.title || form.step.replace("{current}", index + 1).replace("{total}", sections.length)}</h2>
              {section.description && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-navy/80">{section.description}</p>}
              {Object.values(errors).some(Boolean) && <div className="mt-4"><Banner variant="danger">{errors.form || "Periksa pertanyaan yang ditandai."}</Banner></div>}
              {status === "changed" && <Button type="button" variant="outline-navy" className="mt-3" onClick={() => window.location.reload()}>Muat ulang formulir</Button>}
            </div>
            <fieldset className="space-y-7" disabled={status === "sending" || status === "changed"}>
              {section.questions.map((field) => <RegistrationQuestion key={field.id} field={field} value={values[field.id]} files={files[field.id] ?? []} form={form}
                error={errors[field.id]} onValue={update} onFiles={(key, entries) => { setFiles((all) => ({ ...all, [key]: entries })); setErrors((all) => ({ ...all, [key]: undefined })); }} />)}
              <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
              <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-5">
                {index > 0 && <Button type="button" variant="outline-navy" onClick={() => step(index - 1)}>{form.previous}</Button>}
                <Button type="submit" variant="maroon" loading={status === "sending"}>
                  {index === sections.length - 1 ? form.submit : form.next}
                  {index < sections.length - 1 && <LordIcon name="arrow-right" size={17} trigger="hover" colors="primary:#ffffff,secondary:#e4c979" />}
                </Button>
              </div>
            </fieldset>
          </form> : <Banner variant="info" title={form.closed}>
            {program.mode === "link" && program.href && <a className="font-semibold underline underline-offset-4" href={program.href} target="_blank" rel="noopener noreferrer">Buka tautan pendaftaran</a>}
          </Banner>}
        </div>
      </div>
    </main>
  );
}
