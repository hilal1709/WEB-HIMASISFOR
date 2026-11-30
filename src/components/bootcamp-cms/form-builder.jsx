"use client";

import { useState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Modal, ModalContent, ModalTitle, ModalDescription } from "@/components/ui/modal";
import { RegistrationPage } from "@/components/bootcamp/registration-page";
import { CHOICE_TYPES, CONTACT_LABELS, FIELD_TYPES, FORM_TEXT, SINGLE_CHOICE, contactColumns, contactQuestions, validateForm } from "@/lib/bootcamp-cms/form";
import { Field, Fields, RowActions, newId, ordered } from "./fields";

const optionsFor = (items, key = "id") => items.map((item) => [item[key], item.label]);
const conditions = (questions) => questions.filter((field) => SINGLE_CHOICE.includes(field.type) && field.options?.length);
const newQuestion = () => ({ id: newId(), label: "", type: "text", required: false, hint: "", options: [], contact: "" });
const newSection = () => ({ id: newId(), title: "", description: "", questions: [] });

function Condition({ allowed, condition, onChange }) {
  const match = allowed.find((field) => field.id === condition?.field);
  if (!allowed.length && !condition) return null;
  const orphan = condition && !match;
  return <div className="space-y-2 border-t border-line pt-3">
    {orphan && <Banner variant="warning">Sumber kondisi sudah dipindah atau dihapus. Pilih pertanyaan sebelumnya atau tampilkan selalu.</Banner>}
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Tampilkan berdasarkan" value={condition?.field || ""} options={[["", "Selalu tampil"], ...(orphan ? [[condition.field, "Sumber perlu diganti"]] : []), ...allowed.map((field) => [field.id, field.label || "Pertanyaan tanpa judul"])]}
        onChange={(field) => onChange(field ? { field, option: allowed.find((item) => item.id === field)?.options[0]?.id ?? "" } : null)} />
      {match && <Field label="Jika jawabannya" value={condition.option} options={[["", "Pilih jawaban"], ...optionsFor(match.options)]}
        onChange={(option) => onChange({ field: match.id, option })} />}
    </div>
  </div>;
}

function QuestionEditor({ field, onChange, prior }) {
  const choice = CHOICE_TYPES.includes(field.type);
  const options = field.options ?? [];
  const contacts = contactColumns(field.type);
  return <div className="space-y-4">
    <Fields object={field} onChange={onChange} fields={[
      ["label", "Pertanyaan"], ["type", "Jenis jawaban", "select", Object.entries(FIELD_TYPES)],
      ["hint", "Petunjuk", "area"], ["required", "Wajib dijawab", "bool"],
      ...(contacts.length ? [["contact", "Kolom kotak masuk", "select", [["", "Jawaban biasa"], ...contacts.map((key) => [key, CONTACT_LABELS[key]])]]] : []),
      ...(field.type === "file" ? [["multiple", "Izinkan beberapa berkas", "bool"]] : []),
    ]} />
    {choice && <div className="space-y-2">
      {options.map((option, index) => <div key={option.id} className="flex items-end gap-2">
        <div className="min-w-0 flex-1"><Field label={`Pilihan ${index + 1}`} value={option.label}
          onChange={(label) => onChange({ ...field, options: options.map((current) => current.id === option.id ? { ...option, label } : current) })} /></div>
        <Button variant="ghost" size="sm" onClick={() => onChange({ ...field, options: options.filter((current) => current.id !== option.id) })}>Hapus</Button>
      </div>)}
      <Button size="sm" variant="outline-navy" onClick={() => onChange({ ...field, options: [...options, { id: newId(), label: "" }] })}>Tambah pilihan</Button>
    </div>}
    <Condition allowed={conditions(prior)} condition={field.condition} onChange={(condition) => onChange({ ...field, condition })} />
  </div>;
}

function QuestionDetails({ initiallyOpen, children }) {
  const [open, setOpen] = useState(initiallyOpen);
  return <details className="border-b border-line pb-3" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>{children}</details>;
}

export function FormBuilder({ program, onChange }) {
  const { form } = program.registration;
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState("");
  const changeSections = (sections) => onChange({ ...form, sections });
  const changeSection = (id, part) => changeSections(form.sections.map((section) => section.id === id ? part : section));
  const duplicatePart = (section) => {
    const ids = new Map(section.questions.map((question) => [question.id, newId()]));
    return { ...section, id: newId(), questions: section.questions.map((question) => ({
      ...question, id: ids.get(question.id), contact: "", condition: question.condition ? { ...question.condition, field: ids.get(question.condition.field) ?? question.condition.field } : null,
    })) };
  };
  const previewForm = () => {
    try {
      setPreview(validateForm(form, true));
      setPreviewError("");
    } catch (error) { setPreviewError(error.message); }
  };
  const labels = {
    title: "Judul form", description: "Pengantar", success: "Pesan sukses", previous: "Tombol kembali", next: "Tombol lanjut", submit: "Tombol kirim",
    returnLabel: "Tautan ke detail program", closed: "Pesan pendaftaran tutup", changed: "Pesan versi berubah", fileHelp: "Petunjuk unggah",
    step: "Label progres", choose: "Placeholder pilihan",
  };
  return <div className="space-y-6">
    <div className="flex flex-wrap items-center gap-2 border-b border-line pb-4">
      <Button variant="outline-navy" onClick={previewForm}>Uji formulir</Button>
      <Button variant="ghost" onClick={() => {
        const section = { ...newSection(), questions: contactQuestions().map((question) => ({ ...question })) };
        const map = new Map(section.questions.map((question) => [question.id, newId()]));
        section.questions = section.questions.map((question) => ({ ...question, id: map.get(question.id), condition: question.condition ? { ...question.condition, field: map.get(question.condition.field) } : null }));
        changeSections([...form.sections, section]);
      }}>Tambahkan templat kontak</Button>
    </div>
    {previewError && <Banner variant="warning">{previewError}</Banner>}
    <Fields object={form} onChange={onChange} fields={Object.keys(FORM_TEXT).map((key) => [key, labels[key], ["description", "success", "closed", "changed"].includes(key) ? "area" : "text",
      undefined, false, key === "step" ? "{current} dan {total} diisi otomatis." : undefined])} />
    {form.sections.map((section, index) => {
      const earlier = form.sections.slice(0, index).flatMap((part) => part.questions);
      const update = (patch) => changeSection(section.id, { ...section, ...patch });
      const updateQuestions = (questions) => update({ questions });
      return <section className="space-y-4 border-t-2 border-maroon/30 pt-5" key={section.id}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-xl">{`Bagian ${index + 1}`}</h3>
          <RowActions label={`bagian ${index + 1}`} index={index} total={form.sections.length}
            onMove={(delta) => changeSections(ordered(form.sections, index, delta))}
            onRemove={() => changeSections(form.sections.filter((item) => item.id !== section.id))}
            onDuplicate={() => changeSections([...form.sections.slice(0, index + 1), duplicatePart(section), ...form.sections.slice(index + 1)])} />
        </div>
        <Fields object={section} onChange={(value) => changeSection(section.id, value)} fields={[["title", "Judul bagian"], ["description", "Petunjuk bagian", "area"]]} />
        <Condition allowed={conditions(earlier)} condition={section.condition} onChange={(condition) => update({ condition })} />
        {section.questions.map((question, position) => <QuestionDetails key={question.id} initiallyOpen={!question.label}>
          <summary className="cursor-pointer list-none rounded py-2 text-sm font-semibold text-navy marker:hidden hover:text-maroon focus-visible:outline-2 focus-visible:outline-maroon">
            <span className="mr-3 text-maroon">{position + 1}.</span>{question.label || "Pertanyaan baru"}<span className="ml-2 text-xs font-normal text-navy/75">{FIELD_TYPES[question.type]}</span>
          </summary>
          <div className="space-y-4 pb-2 pt-3">
            <QuestionEditor field={question} prior={[...earlier, ...section.questions.slice(0, position)]} onChange={(field) => updateQuestions(section.questions.map((item) => item.id === field.id ? field : item))} />
            <RowActions label={`pertanyaan ${position + 1}`} index={position} total={section.questions.length}
              onMove={(delta) => updateQuestions(ordered(section.questions, position, delta))}
              onRemove={() => updateQuestions(section.questions.filter((item) => item.id !== question.id))}
              onDuplicate={() => updateQuestions([...section.questions.slice(0, position + 1), { ...question, id: newId(), contact: "" }, ...section.questions.slice(position + 1)])} />
          </div>
        </QuestionDetails>)}
        <Button variant="outline-navy" size="sm" onClick={() => updateQuestions([...section.questions, newQuestion()])}>Tambah pertanyaan</Button>
      </section>;
    })}
    <Button variant="maroon" size="sm" onClick={() => changeSections([...form.sections, newSection()])}>Tambah bagian</Button>
    <Modal open={Boolean(preview)} onOpenChange={(open) => !open && setPreview(null)}>
      <ModalContent className="max-h-[calc(100dvh-2rem)] max-w-5xl overflow-y-auto p-0">
        <ModalTitle className="px-6 pb-4 pt-5">Uji formulir</ModalTitle>
        <ModalDescription className="sr-only">Isi alur menggunakan contoh jawaban.</ModalDescription>
        {preview && <RegistrationPage program={{ title: program.title || "Program baru", mode: "form", form: preview }} preview />}
      </ModalContent>
    </Modal>
  </div>;
}
