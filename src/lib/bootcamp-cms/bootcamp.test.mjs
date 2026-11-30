import assert from "node:assert/strict";
import test from "node:test";
import { initialBootcamp, resolveBootcamp, validateBootcamp } from "./schema.js";
import { initialForm, safeLink, validateForm, visibleForm } from "./form.js";
import { collectRegistration, csvCell, responsesFor } from "./registrations.js";

const attachment = { id: "attachment", type: "file", label: "Dokumen", required: true };
const pathForm = () => ({
  ...initialForm(),
  sections: [
    { id: "first", questions: [{ id: "hasFile", type: "radio", label: "Punya dokumen?", required: true, options: [{ id: "yes", label: "Ya" }, { id: "no", label: "Tidak" }] }] },
    { id: "second", condition: { field: "hasFile", option: "yes" }, questions: [attachment] },
  ],
});

test("preserves legacy catalogue data and restores registered form settings by slug", () => {
  const content = initialBootcamp({ data: JSON.stringify({
    intro: "Konten lama",
    bootcamps: [{ slug: "erp-sap", title: "ERP resmi", seats: 30 }],
    courses: [{ slug: "dasar-sap", registration: { mode: "form", fields: [{ key: "custom", type: "text", label: "Pengalaman" }] } }],
  }) });
  const published = validateBootcamp(content, { live: content, publish: true });
  const page = resolveBootcamp(published);
  assert.equal(page.intro.bootcamp, "Konten lama");
  assert.equal(page.bootcamps[0].title, "ERP resmi");
  assert.equal(page.courses[0].registration.mode, "form");
  assert.equal(page.courses[0].registration.form, undefined);
  assert.equal(published.courses[0].registration.form.sections[0].questions[0].label, "Pengalaman");
});

test("keeps empty archived catalogues empty and protects older slugs", () => {
  const live = initialBootcamp();
  const value = structuredClone(live);
  value.bootcamps.forEach((item) => { item.archived = true; });
  value.courses.forEach((item) => { item.visible = false; });
  const result = resolveBootcamp(validateBootcamp(value, { live, publish: true }));
  assert.deepEqual(result.bootcamps, []);
  assert.deepEqual(result.courses, []);
  value.courses[0].slug = "another-url";
  assert.throws(() => validateBootcamp(value, { live, publish: true }), /Slug program/);
});

test("includes all visible CMS lecturers even without quotes or matching tracks", () => {
  const value = initialBootcamp();
  const lecturers = Array.from({ length: 6 }, (_, i) => ({
    slug: `dosen-${i}`, name: `Dosen ${i}`, fields: i === 0 ? [value.bootcamps[0].track] : [], quote: i === 0 ? "Kutipan" : null,
  }));
  const page = resolveBootcamp(value, { dosen: { lecturers } });
  assert.deepEqual(page.mentors.slice(0, 6).map((item) => item.slug), lecturers.map((item) => item.slug));
  assert.equal(page.mentors[0].track, value.bootcamps[0].track);
  assert.equal(page.mentors[1].quote, null);
  value.mentors.auto = false;
  assert.equal(resolveBootcamp(value, { dosen: { lecturers } }).mentors.length, value.mentors.items.length);
});

test("validates one registration channel and rejects unsafe external URLs", () => {
  const value = initialBootcamp();
  const program = value.courses[0];
  program.registration = { ...program.registration, mode: "link", href: "javascript:alert(1)" };
  assert.throws(() => validateBootcamp(value, { publish: true }), /URL/);
  assert.equal(safeLink("/\\example.org/bad"), "");
  assert.equal(safeLink("https://contoh.id/form", true), "https://contoh.id/form");
  program.registration.href = "https://contoh.id/form";
  assert.equal(resolveBootcamp(validateBootcamp(value, { publish: true })).courses[0].registration.href, program.registration.href);
});

test("evaluates conditions using earlier visible answers and rejects missing dependencies", () => {
  const form = validateForm(pathForm(), true);
  assert.equal(visibleForm(form.sections, { hasFile: "yes" }).length, 2);
  assert.equal(visibleForm(form.sections, { hasFile: "no" }).length, 1);
  const invalid = pathForm();
  invalid.sections.reverse();
  assert.throws(() => validateForm(invalid, true), /sebelumnya/);
});

test("validates required bytes, rejects spoofed files and ignores a hidden upload", async () => {
  const form = validateForm(pathForm(), true);
  const data = new FormData();
  data.set("answers", JSON.stringify({ hasFile: "yes" }));
  let result = await collectRegistration(data, form);
  assert.match(result.errors.attachment, /Unggah/);
  data.set("documents_attachment", new File(["foo"], "wrong.pdf", { type: "application/pdf" }));
  result = await collectRegistration(data, form);
  assert.match(result.errors.attachment, /jenisnya/);
  data.set("documents_attachment", new File(["%PDF-1.4"], "valid.pdf", { type: "application/pdf" }));
  result = await collectRegistration(data, form);
  assert.deepEqual(result.errors, {});
  assert.equal(result.contact.email, null);
  assert.equal(result.uploads[0].questionKey, "attachment");
  assert.equal(result.answers.find((answer) => answer.key === "hasFile").value, "Ya");
  data.set("answers", JSON.stringify({ hasFile: "no", attachment: "disallowed" }));
  result = await collectRegistration(data, form);
  assert.deepEqual(result.uploads, []);
  assert.equal(result.answers.length, 1);
});

test("retains question labels in snapshots and escapes CSV formulas", () => {
  const answers = [{ key: "q1", label: "Label saat dikirim", value: "Jawaban" }];
  assert.deepEqual(responsesFor({ formRevision: "saved", answers: JSON.stringify(answers) }), answers);
  assert.deepEqual(responsesFor({ answers: '{"motivasi":"belajar"}' }), [{ key: "motivasi", label: "motivasi", value: "belajar" }]);
  assert.equal(csvCell('  =cmd("a")'), '"\'  =cmd(""a"")"');
});
