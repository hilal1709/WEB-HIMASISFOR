import assert from "node:assert/strict";
import { test } from "node:test";
import { SERVICES, estimateReady, loketStatus } from "../layanan-content.js";
import { initialLayanan, resolveLayanan, validateLayanan } from "./schema.js";
import { compatibleAnswers, validateLayananSubmission } from "./submission.js";

test("loads the previous CMS content and keeps its stable service identifiers", () => {
  const legacy = { data: JSON.stringify({
    intro: "Informasi loket.",
    contact: { room: "Ruang Uji", building: "Gedung A" },
    notice: { title: "Lewat loket baru", service: "surat-aktif" },
    hours: [{ day: 1, open: "8.00", close: "15.30" }],
    services: [{ key: "surat-aktif", sla: 5, needs: ["KTM"], hidden: true }],
  }) };
  const value = validateLayanan(initialLayanan(legacy), { publish: true });
  assert.deepEqual(value.services.map(({ key }) => key), SERVICES.map(({ key }) => key));
  assert.equal(value.intro.body, "Informasi loket.");
  assert.equal(value.contact.room, "Ruang Uji");
  assert.equal(value.hours[0].open, "08:00");
  assert.equal(value.services[0].sla, 5);
  assert.deepEqual(value.services[0].needs, ["KTM"]);
  assert.equal(value.services[0].sample, false);
  const data = resolveLayanan(value);
  assert.ok(!data.services.some(({ key }) => key === "surat-aktif"));
  assert.equal(data.notice.service, "");
});

test("keeps blank values, closed days, and hidden or reordered blocks", () => {
  const value = initialLayanan();
  value.contact.room = "";
  value.notice.visible = false;
  value.hours = [];
  value.faq = [];
  value.services[0].needs = [];
  value.blocks.reverse();
  value.blocks[0].visible = false;
  const data = resolveLayanan(validateLayanan(value, { publish: true }));
  assert.equal(data.contact.room, "");
  assert.equal(data.notice, null);
  assert.deepEqual(data.faq, []);
  assert.deepEqual(data.services[0].needs, []);
  assert.deepEqual(data.blocks, value.blocks);
  assert.equal(loketStatus(new Date(), data.hours).next, null);
  assert.equal(estimateReady(2, new Date(), data.hours), null);
});

test("validates references and keeps published services available for old ticket lookups", () => {
  const live = initialLayanan();
  const value = initialLayanan();
  value.services = value.services.slice(1);
  assert.throws(() => validateLayanan(value, { live }), /Arsipkan layanan/);
  const draft = initialLayanan();
  draft.services[0].category = "";
  assert.doesNotThrow(() => validateLayanan(draft));
  assert.throws(() => validateLayanan(draft, { publish: true }), /Pilih kategori/);
  draft.services[0].category = live.services[0].category;
  draft.notice.action = "link";
  draft.notice.href = "javascript:alert(1)";
  assert.throws(() => validateLayanan(draft, { publish: true }), /https/);
  draft.notice.href = "https://example.invalid";
  draft.notice.label = "Lihat detail";
  draft.copy.hero.bukaLagi = "Buka pada {besok}";
  assert.throws(() => validateLayanan(draft, { publish: true }), /Variabel/);
});

test("uses the WIB calendar even when UTC and WIB have different weekdays", () => {
  const monday = [{ day: 1, open: "06:00", close: "15:00", rest: ["12:00", "13:00"] }];
  assert.equal(loketStatus(new Date("2026-11-29T23:30Z"), monday).open, true);
  assert.equal(loketStatus(new Date("2026-11-30T05:15Z"), monday).resting, true);
  assert.equal(estimateReady(1, new Date("2026-11-29T23:30Z"), monday).toISOString(), "2026-12-07T05:00:00.000Z");
});

test("validates custom types and retains only compatible answers after revision changes", () => {
  const config = initialLayanan();
  const service = config.services[0];
  service.fields = [
    { name: "tanggal", label: "Tanggal", type: "date", required: true },
    { name: "pilihan", label: "Pilihan", type: "select", options: ["Daring", "Loket"], required: true },
  ];
  service.phoneMode = "hidden";
  service.attachmentMode = "required";
  const form = {
    name: "Nama Uji", nim: "301000001", email: "uji@example.invalid", phone: "082123000111",
    attachment: "https://example.invalid/berkas", confirm: true, fields: { tanggal: "2026-02-29", pilihan: "Loket", lama: "A" },
  };
  const invalid = validateLayananSubmission(form, service, config.copy);
  assert.ok(Object.hasOwn(invalid.errors, "fields.tanggal"));
  assert.equal(invalid.value.phone, null);
  form.fields.tanggal = "2028-02-29";
  assert.deepEqual(validateLayananSubmission(form, service, config.copy).errors, {});
  service.fields[1].options = ["Daring"];
  assert.deepEqual(compatibleAnswers(service, form.fields), { tanggal: "2028-02-29" });
});
