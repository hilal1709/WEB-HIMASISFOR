"use client";

import { useState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { ScholarshipApplicationForm } from "@/components/beasiswa/scholarship-application-form";
import { ANSWER_MESSAGES, CHOICE_TYPES, CONTACT_LABELS, FIELD_TYPES, FORM_TEXT, SINGLE_CHOICE, contactColumns } from "@/lib/bootcamp-cms/form";
import { FORM_FEEDBACK } from "@/lib/beasiswa-cms/copy";
import { contactTemplate } from "@/lib/beasiswa-cms/schema";
import { cn } from "@/lib/utils";
import { editAt, Field, Move, moveAt, newId, TextSet, Toggle } from "./fields";
import styles from "./workspace.module.css";

const names = (fields) => fields.filter((field) => SINGLE_CHOICE.includes(field.type) && field.options?.length);
const nameOf = (field) => field.label || "Pertanyaan tanpa judul";

function Condition({ prior, value, onChange }) {
  const candidates = names(prior);
  const field = candidates.find((item) => item.id === value?.field);
  const orphan = value?.field && (!field || !field.options.some((item) => item.id === value.option));
  if (!candidates.length && !value) return null;
  return <div className="space-y-3 border-t border-line pt-3">
    {orphan && <Banner variant="warning">Pilih kembali pertanyaan dan jawaban pemicu.</Banner>}
    <Field label="Tampilkan berdasarkan" value={value?.field ?? ""} onChange={(id) => onChange(id ? { field: id, option: candidates.find((item) => item.id === id)?.options[0]?.id ?? "" } : null)}
      options={[["", "Selalu tampil"], ...candidates.map((option) => [option.id, nameOf(option)]), ...(value?.field && !field ? [[value.field, "Pertanyaan sudah dipindah atau dihapus"]] : [])]} />
    {field && <Field label="Jika jawabannya" value={value.option} onChange={(option) => onChange({ field: field.id, option })}
      options={[["", "Pilih jawaban"], ...field.options.map((option) => [option.id, option.label || "Pilihan tanpa label"])]} />}
  </div>;
}

function QuestionEditor({ question, prior, onChange }) {
  const options = question.options ?? [];
  const contacts = contactColumns(question.type);
  const update = (key, value) => onChange({ ...question, [key]: value });
  return <div className="space-y-3">
    <Field label="Pertanyaan" value={question.label} onChange={(label) => update("label", label)} />
    <Field label="Jenis jawaban" value={question.type} onChange={(type) => onChange({
      ...question, type, options: CHOICE_TYPES.includes(type) ? options : [], contact: contactColumns(type).includes(question.contact) ? question.contact : "",
      multiple: type === "file" && question.multiple,
    })} options={Object.entries(FIELD_TYPES)} />
    <Field label="Petunjuk pengisian" value={question.hint} onChange={(hint) => update("hint", hint)} rows={2} />
    <Toggle checked={question.required} onChange={(required) => update("required", required)}>Wajib dijawab</Toggle>
    {contacts.length > 0 && <Field label="Kolom di daftar pendaftar" value={question.contact} onChange={(contact) => update("contact", contact)}
      options={[["", "Jawaban biasa"], ...contacts.map((id) => [id, id === "audience" ? "Status pendaftar" : CONTACT_LABELS[id]])]} />}
    {question.type === "file" && <Toggle checked={question.multiple} onChange={(multiple) => update("multiple", multiple)}>Izinkan beberapa berkas</Toggle>}
    {CHOICE_TYPES.includes(question.type) && <div className="space-y-3 border-t border-line pt-3">
      {options.map((option, index) => <div key={option.id} className="flex items-end gap-2">
        <Field className="flex-1" label={`Pilihan ${index + 1}`} value={option.label} onChange={(label) => update("options", editAt(options, index, { ...option, label }))} />
        <Button type="button" size="sm" variant="ghost" onClick={() => update("options", options.filter((_, i) => i !== index))} aria-label={`Hapus pilihan ${index + 1}`}>Hapus</Button>
      </div>)}
      <Button type="button" variant="outline-navy" size="sm" onClick={() => update("options", [...options, { id: newId(), label: "" }])}>Tambah pilihan</Button>
    </div>}
    <Condition prior={prior} value={question.condition} onChange={(condition) => update("condition", condition)} />
  </div>;
}

export function FormEditor({ program, onChange }) {
  const form = program.registration.form;
  const [sectionKey, setSectionKey] = useState("");
  const [questionKey, setQuestionKey] = useState("");
  const [simulation, setSimulation] = useState(0);
  const index = Math.max(0, form.sections.findIndex((item) => item.id === sectionKey));
  const section = form.sections[index];
  const questions = section?.questions ?? [];
  const questionIndex = Math.max(0, questions.findIndex((item) => item.id === questionKey));
  const question = questions[questionIndex];
  const prior = form.sections.slice(0, index).flatMap((item) => item.questions);
  const write = (next) => onChange({ ...program.registration, form: next });
  const setSections = (sections) => write({ ...form, sections });
  const changeSection = (next) => setSections(editAt(form.sections, index, next));
  const changeQuestions = (next) => changeSection({ ...section, questions: next });

  const addSection = () => {
    const id = newId();
    setSections([...form.sections, { id, title: "", description: "", questions: [] }]);
    setSectionKey(id);
    setQuestionKey("");
  };
  const addQuestions = (items) => {
    changeQuestions([...questions, ...items]);
    setQuestionKey(items[0].id);
  };

  return <div className="space-y-5">
    <div className={styles.formDesk}>
      <div className={styles.formPaper}>
        <div className={styles.formPaperInner}>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <h3 className="text-sm font-semibold">Simulasi formulir</h3>
            <Button type="button" variant="ghost" size="sm" onClick={() => setSimulation((current) => current + 1)}>Mulai ulang</Button>
          </div>
          {form.sections.some((entry) => entry.questions.some((item) => item.label)) ? <ScholarshipApplicationForm key={simulation} scholarship={{ ...program, name: program.name || "Formulir beasiswa" }} preview />
            : <p className="py-6 text-sm text-navy/70">Tambahkan pertanyaan untuk memulai simulasi.</p>}
        </div>
      </div>
      <div className="min-w-0 space-y-4 bg-cream/60 p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-2">
          {section && <Field label="Bagian formulir" className="min-w-40 flex-1" value={section.id} onChange={(id) => { setSectionKey(id); setQuestionKey(""); }}
            options={form.sections.map((entry, i) => [entry.id, entry.title || `Bagian ${i + 1}`])} />}
          <Button type="button" variant="outline-navy" size="sm" onClick={addSection} disabled={form.sections.length >= 20}>Tambah bagian</Button>
        </div>
        {section && <>
          <details className="border-y border-line py-3">
            <summary className="cursor-pointer text-sm font-semibold">Pengaturan bagian</summary>
            <div className="mt-3 space-y-3">
              <Field label="Judul bagian" value={section.title} onChange={(title) => changeSection({ ...section, title })} />
              <Field label="Pengantar bagian" value={section.description} onChange={(description) => changeSection({ ...section, description })} rows={2} />
              <Condition prior={prior} value={section.condition} onChange={(condition) => changeSection({ ...section, condition })} />
              <div className="flex flex-wrap items-center justify-between gap-1">
                <Move index={index} length={form.sections.length} label="bagian" onMove={(offset) => setSections(moveAt(form.sections, index, offset))} />
                <Button type="button" variant="ghost" size="sm" disabled={form.sections.length === 1} onClick={() => { setSections(form.sections.filter((item) => item.id !== section.id)); setSectionKey(""); setQuestionKey(""); }}>Hapus bagian</Button>
              </div>
            </div>
          </details>
          <div className="flex flex-wrap gap-2">
            <Button variant="maroon" size="sm" type="button" onClick={() => addQuestions([{ id: newId(), type: "text", label: "", required: false, options: [] }])}>Tambah pertanyaan</Button>
            {!questions.length && <Button variant="outline-navy" size="sm" type="button" onClick={() => addQuestions(contactTemplate().map((item) => ({ ...item, id: newId() })))}>Templat kontak</Button>}
          </div>
          {questions.length > 0 && <>
            <div className="flex flex-wrap items-end gap-2">
              <Field className="min-w-40 flex-1" label="Pilih pertanyaan" value={question.id} onChange={setQuestionKey}
                options={questions.map((entry, i) => [entry.id, `${i + 1}. ${nameOf(entry)}`])} />
              <Move index={questionIndex} length={questions.length} label="pertanyaan" onMove={(offset) => changeQuestions(moveAt(questions, questionIndex, offset))} />
            </div>
            <QuestionEditor question={question} prior={[...prior, ...questions.slice(0, questionIndex)]}
              onChange={(next) => changeQuestions(editAt(questions, questionIndex, next))} />
            <Button variant="ghost" type="button" size="sm" className="text-maroon" onClick={() => { changeQuestions(questions.filter((item) => item.id !== question.id)); setQuestionKey(""); }}>Hapus pertanyaan</Button>
          </>}
        </>}
      </div>
    </div>
    <details className="border-y border-line bg-white px-4 py-4 sm:px-5">
      <summary className="cursor-pointer text-sm font-semibold">Judul, label aksi, dan pesan formulir</summary>
      <div className="mt-4"><TextSet defaults={{ ...FORM_TEXT, ...FORM_FEEDBACK }} value={form} onChange={write} /></div>
    </details>
    <details className="border-y border-line bg-white px-4 py-4 sm:px-5">
      <summary className="cursor-pointer text-sm font-semibold">Pesan validasi jawaban</summary>
      <div className="mt-4"><TextSet defaults={ANSWER_MESSAGES} value={form.validation ?? ANSWER_MESSAGES} onChange={(validation) => write({ ...form, validation })} /></div>
    </details>
  </div>;
}
