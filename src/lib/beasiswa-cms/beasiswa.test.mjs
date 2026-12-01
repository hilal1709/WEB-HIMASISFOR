import test from "node:test";
import assert from "node:assert/strict";
import { collectRegistration, responsesFor } from "../bootcamp-cms/registrations.js";
import { assess, blankForm, cleanProfile, initialBeasiswa, newScholarship, resolveBeasiswa, validateBeasiswa } from "./schema.js";
import { dateLabel, nextWindow, registrationOpen, validWindow, yearWindows } from "./schedule.js";

test("imports legacy text, hidden items, custom-form fields, and stable slugs", () => {
  const intro = "Sunting halaman dan lihat pilihan bantuan yang sesuai dengan kebutuhanmu.";
  const page = initialBeasiswa({ data: JSON.stringify({ intro, items: [
    { slug: "kip-kuliah", registration: { mode: "form", fields: [{ key: "essay", type: "textarea", label: "Esai motivasi", required: true }] } },
    { slug: "mitra-sig", hidden: true },
    { slug: "baru", name: "Program tambahan", coverage: 52, href: "https://example.org/daftar" },
  ] }) });
  const old = page.items.find((item) => item.slug === "kip-kuliah");
  assert.equal(page.copy.hero.body, intro);
  assert.equal(old.sample, true);
  assert.equal(old.registration.form.sections[0].questions[0].label, "Esai motivasi");
  assert.ok(!resolveBeasiswa(page).items.some((item) => item.slug === "mitra-sig"));
  assert.equal(page.items.at(-1).registration.availability, "manual");
  const edited = structuredClone(page);
  edited.items[0].slug = "beda";
  assert.throws(() => validateBeasiswa(edited, { publish: true, live: page }), /Slug program/);
});

test("keeps empty published content and explicit copy and section changes", () => {
  const page = structuredClone(initialBeasiswa());
  page.items = [];
  page.copy.hero.body = "";
  page.blocks.reverse();
  page.blocks[0].visible = false;
  const value = resolveBeasiswa(validateBeasiswa(page, { publish: true }));
  assert.deepEqual(value.items, []);
  assert.equal(value.copy.hero.body, "");
  assert.deepEqual(value.blocks[0], { key: "dompet", visible: false });
});

test("scheduled forms open and close at the same WIB dates as the calendar", () => {
  const item = newScholarship("beasiswa_1");
  item.windows = [{ open: "2026-12-01", close: "2026-12-01", label: "Pendaftaran" }];
  item.registration = { ...item.registration, mode: "form", availability: "scheduled" };
  assert.equal(registrationOpen(item, new Date("2026-11-30T16:59:59Z")), false);
  assert.equal(registrationOpen(item, new Date("2026-11-30T17:00:00Z")), true);
  const end = new Date("2026-12-01T16:59:59.999Z");
  assert.equal(registrationOpen(item, end), true);
  assert.equal(dateLabel(nextWindow(item, end).close, { day: "numeric" }), "1");
  assert.equal(registrationOpen(item, new Date("2026-12-01T17:00:00Z")), false);
  assert.equal(nextWindow(item, new Date("2026-12-02T00:00:00Z")), null);
  item.registration.availability = "manual";
  assert.equal(registrationOpen(item, new Date("2026-11-30T16:59:59Z")), true);
  item.hidden = true;
  assert.equal(registrationOpen(item, end), false);
});

test("validates real date ranges and clips annual periods that cross January", () => {
  assert.equal(validWindow({ open: "2026-02-29", close: "2026-03-02" }), false);
  assert.equal(validWindow({ open: "2026-12-01", close: "12-08" }), false);
  assert.equal(validWindow({ open: "2026-12-01", close: "2026-11-30" }), false);
  const item = { windows: [{ open: "12-20", close: "01-15", label: "Lintas tahun" }] };
  const now = new Date("2027-01-02T02:00:00Z");
  assert.equal(nextWindow(item, now).state, "buka");
  assert.equal(nextWindow(item, now).closeDate, "2027-01-15");
  const displayed = yearWindows(item, now);
  assert.equal(displayed[0].from, 0);
  assert.equal(displayed[1].to, 12);
});

test("uses stable choice keys for eligibility after editing labels and order", () => {
  const page = structuredClone(initialBeasiswa());
  const item = page.items[0];
  const choices = page.choices;
  const profile = cleanProfile({ ipk: 3.3, semester: 1, income: "lt2" }, choices);
  assert.equal(assess(item, profile, choices, page.copy.cek).status, "layak");
  choices.income.find((option) => option.key === "2-4").label = "Kelompok kedua";
  assert.match(assess(item, profile, choices, page.copy.cek).checks.find((check) => check.key === "income").label, /Kelompok kedua/);
  choices.income.reverse();
  assert.equal(assess(item, profile, choices, page.copy.cek).status, "belum");
});

test("validates a contact-free form and retains the submitted label when forms change", async () => {
  const page = initialBeasiswa();
  const item = { ...newScholarship("baru"), name: "Dana studi", slug: "dana-studi" };
  item.registration = {
    mode: "form", availability: "manual", href: "", form: { ...blankForm(), sections: [{ id: "main", questions: [
      { id: "choice", label: "Butuh bantuan biaya?", type: "radio", required: true, options: [{ id: "yes", label: "Ya" }, { id: "no", label: "Belum" }] },
      { id: "file", label: "Dokumen", type: "file", required: true, condition: { field: "choice", option: "yes" } },
    ] }] },
  };
  page.items = [item];
  const form = validateBeasiswa(page, { publish: true }).items[0].registration.form;
  const payload = new FormData();
  payload.set("answers", JSON.stringify({ choice: "no" }));
  const result = await collectRegistration(payload, form);
  assert.deepEqual(result.errors, {});
  assert.equal(result.contact.name, null);
  form.sections[0].questions[0].label = "Judul baru";
  assert.deepEqual(responsesFor({ answers: JSON.stringify(result.answers), formRevision: "rev" }), [{ key: "choice", label: "Butuh bantuan biaya?", value: "Belum" }]);
  payload.set("answers", JSON.stringify({ choice: "yes" }));
  assert.ok((await collectRegistration(payload, form)).errors.file);
  item.registration.availability = "scheduled";
  assert.throws(() => validateBeasiswa(page, { publish: true }), /Tambahkan periode/);
});
