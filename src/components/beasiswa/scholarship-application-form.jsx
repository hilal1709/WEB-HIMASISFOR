"use client";

import { useEffect, useId, useRef, useState } from "react";
import { DialogDescription, DialogTitle } from "@radix-ui/react-dialog";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { RegistrationQuestion } from "@/components/bootcamp/registration-page";
import { LordIcon } from "@/components/media/lord-icon";
import { MAX_FILES, MAX_UPLOAD_BYTES, validateAnswer, visibleForm } from "@/lib/bootcamp-cms/form";
import { FORM_FEEDBACK, phrase } from "@/lib/beasiswa-cms/copy";

export function ScholarshipApplicationForm({ scholarship, preview = false, dialog = false, onBack }) {
  const { registration, slug, name } = scholarship;
  const form = { ...FORM_FEEDBACK, ...registration.form };
  const [values, setValues] = useState({});
  const [files, setFiles] = useState({});
  const [errors, setErrors] = useState({});
  const [sectionId, setSectionId] = useState("");
  const [status, setStatus] = useState("ready");
  const heading = useRef(null);
  const opened = useRef(false);
  const submissionKey = useRef("");
  const inFlight = useRef(false);
  const sections = visibleForm(form.sections, values);
  const index = Math.max(0, sections.findIndex((section) => section.id === sectionId));
  const section = sections[index];
  const title = form.title || name;
  const titleId = useId();
  const Title = dialog ? DialogTitle : "h3";
  const Description = dialog ? DialogDescription : "p";
  const focusHeading = () => requestAnimationFrame(() => heading.current?.focus());

  useEffect(() => {
    if (dialog && !opened.current) {
      opened.current = true;
      heading.current?.focus();
    }
  }, [dialog]);

  function step(position) {
    setSectionId(sections[position]?.id ?? "");
    setErrors({});
    focusHeading();
  }

  function update(id, value) {
    const next = { ...values, [id]: value };
    const shown = new Set(visibleForm(form.sections, next).flatMap((entry) => entry.questions.map((question) => question.id)));
    setValues(Object.fromEntries(Object.entries(next).filter(([key]) => shown.has(key))));
    setFiles((current) => Object.fromEntries(Object.entries(current).filter(([key]) => shown.has(key))));
    setErrors((current) => ({ ...current, [id]: undefined }));
  }

  function markErrors(invalid) {
    setErrors(invalid);
    const bad = sections.find((entry) => entry.questions.some((question) => invalid[question.id]));
    if (bad) setSectionId(bad.id);
    focusHeading();
  }

  async function submit(event) {
    event.preventDefault();
    if (!section || inFlight.current || status === "changed") return;
    const final = index === sections.length - 1;
    const questions = final ? sections.flatMap((entry) => entry.questions) : section.questions;
    const invalid = Object.fromEntries(questions.map((question) => [question.id, validateAnswer(question, values[question.id], files[question.id], form.validation)]).filter(([, message]) => message));
    if (Object.keys(invalid).length) return markErrors(invalid);
    if (!final) return step(index + 1);

    const uploads = Object.values(files).flat();
    if (uploads.length > MAX_FILES || uploads.reduce((count, file) => count + file.size, 0) > MAX_UPLOAD_BYTES) {
      return markErrors({ form: [phrase(form.limit, { jumlah: MAX_FILES }), form.fileHelp].filter(Boolean).join(" ") });
    }
    if (preview) {
      setStatus("done");
      focusHeading();
      return;
    }

    submissionKey.current ||= crypto.randomUUID();
    const body = new FormData();
    body.set("website", String(new FormData(event.currentTarget).get("website") || ""));
    body.set("scholarshipSlug", slug);
    body.set("formRevision", registration.revision);
    body.set("submissionKey", submissionKey.current);
    body.set("answers", JSON.stringify(values));
    Object.entries(files).forEach(([id, entries]) => entries.forEach((file) => body.append(`documents_${id}`, file)));
    inFlight.current = true;
    setStatus("sending");
    setErrors({});
    try {
      const response = await fetch("/api/scholarship-applications", { method: "POST", body });
      const result = await response.json().catch(() => null);
      if (response.ok && result?.success) {
        setStatus("done");
        setValues({});
        setFiles({});
        focusHeading();
      } else {
        setStatus(response.status === 409 ? "changed" : "ready");
        const message = { 409: form.changed, 413: form.fileHelp, 429: form.rateLimit }[response.status] ?? form.retry;
        markErrors(result?.errors && !result.errors.form ? result.errors : { form: message });
      }
    } catch {
      setStatus("ready");
      markErrors({ form: form.connection });
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <div className="space-y-5 py-1 text-navy">
      <header className="pr-6">
        <Title id={dialog ? undefined : titleId} ref={heading} tabIndex={-1} className="text-balance font-serif text-2xl outline-none sm:text-3xl">{title}</Title>
        {dialog || form.description ? <Description className={form.description ? "mt-2 text-sm leading-relaxed text-navy/75" : "sr-only"}>{form.description || title}</Description> : null}
      </header>
      {status === "done" ? (
        <div className="border-y border-gold/65 bg-cream py-5 px-4" role="status">
          <p className="flex items-center gap-3 text-base font-semibold"><LordIcon name="check" size={24} trigger="once" />{form.success}</p>
          {onBack && <Button variant="outline-navy" className="mt-4" type="button" onClick={onBack}>{form.returnLabel}</Button>}
        </div>
      ) : section ? (
        <form onSubmit={submit} aria-labelledby={dialog ? undefined : titleId} aria-busy={status === "sending"} noValidate className="space-y-5">
          {sections.length > 1 && <div className="space-y-2 text-xs font-semibold text-navy/75">
            <p>{phrase(form.step, { current: index + 1, total: sections.length })}</p>
            <div role="progressbar" aria-label={phrase(form.step, { current: index + 1, total: sections.length })} aria-valuemin={0} aria-valuemax={sections.length} aria-valuenow={index + 1} className="h-1 bg-gold/20">
              <div className="h-full bg-maroon transition-[width] duration-200 motion-reduce:transition-none" style={{ width: `${(index + 1) / sections.length * 100}%` }} />
            </div>
          </div>}
          {errors.form && <Banner variant="danger">{errors.form}</Banner>}
          {!errors.form && Object.values(errors).some(Boolean) && <p role="alert" className="text-sm text-maroon">{form.invalid}</p>}
          {(section.title || section.description) && <div>
            {section.title && <h4 className="font-serif text-lg">{section.title}</h4>}
            {section.description && <p className="mt-1 text-sm text-navy/75">{section.description}</p>}
          </div>}
          <fieldset disabled={status === "sending" || status === "changed"} className="min-w-0 space-y-5">
            {section.questions.map((field) => <RegistrationQuestion key={field.id} field={field} value={values[field.id]} files={files[field.id] ?? []} form={form}
              error={errors[field.id]} onValue={update} onFiles={(id, uploads) => {
                setFiles((current) => ({ ...current, [id]: uploads }));
                setErrors((current) => ({ ...current, [id]: undefined }));
              }} />)}
          </fieldset>
          <input name="website" tabIndex={-1} aria-hidden="true" autoComplete="off" className="absolute left-[-9999px] top-0" />
          <div className="flex flex-wrap justify-between gap-3 border-t border-line pt-4">
            {(index > 0 || onBack) && <Button type="button" variant="outline-navy" disabled={status === "sending"} onClick={index > 0 ? () => step(index - 1) : onBack}>
              {index > 0 ? form.previous : form.returnLabel}
            </Button>}
            <Button type="submit" className="ml-auto" variant="maroon" disabled={status === "changed"} loading={status === "sending"}>
              {status === "sending" ? form.sending : index === sections.length - 1 ? form.submit : form.next}
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-4"><Banner variant="warning">{form.closed}</Banner>{onBack && <Button variant="outline-navy" type="button" onClick={onBack}>{form.returnLabel}</Button>}</div>
      )}
    </div>
  );
}
