import assert from "node:assert/strict";
import { test } from "node:test";
import { ADDRESS, composeLetter, letterSubject } from "../kontak-content.js";
import { initialKontak, KontakValidation, resolveKontak, validateKontak } from "./schema.js";

const invalid = (path) => (error) => error instanceof KontakValidation && error.path === path;

test("seeds the existing layout, topic identifiers, address, and legacy overrides", () => {
  const legacy = { data: JSON.stringify({
    intro: "Surat ke Sekretariat",
    email: "kontak@example.com",
    whatsapp: "0812 3456 7890",
    desks: [null, { key: "sekretariat", name: "Sekretariat baru", handles: "Urusan kuliah" }],
  }) };
  const page = resolveKontak(validateKontak(initialKontak(legacy), { publish: true }));
  assert.deepEqual(page.layout.map(({ key }) => key), ["hero", "papan-sambung", "surat", "lokasi", "media-sosial"]);
  assert.equal(page.copy.hero.intro, "Surat ke Sekretariat");
  assert.equal(page.topics.find(({ key }) => key === "akademik").desk, "sekretariat");
  assert.equal(page.desks.find(({ key }) => key === "sekretariat").name, "Sekretariat baru");
  assert.equal(page.desks.find(({ key }) => key === "sekretariat").sample, false);
  assert.equal(page.office.address, ADDRESS);
  assert.deepEqual(page.channels, { email: "kontak@example.com", whatsapp: "6281234567890" });
});

test("resolves inherited channels and optional sections, including intentional blanks", () => {
  const value = initialKontak();
  value.channels.whatsapp.mode = "off";
  value.layout.reverse();
  value.layout.find(({ key }) => key === "lokasi").hidden = true;
  value.settings.showRole = false;
  value.copy.hero.intro = "";
  value.office.addressLines = ["Kampus A", "Jalan Contoh"];
  value.office.mapQuery = "Kampus A & Gedung B";
  const page = resolveKontak(validateKontak(value, { publish: true }), { email: "prodi@example.com", whatsapp: "08123456789", room: "Loket", building: "Gedung A" });
  assert.equal(page.layout[0].key, "media-sosial");
  assert.equal(page.show.lokasi, false);
  assert.equal(page.copy.hero.intro, "");
  assert.deepEqual(page.roles, []);
  assert.deepEqual(page.channels, { email: "prodi@example.com", whatsapp: "" });
  assert.equal(page.office.room, "Loket");
  assert.equal(page.office.address, "Kampus A, Jalan Contoh");
  assert.equal(new URL(page.office.directions).searchParams.get("destination"), "Kampus A & Gedung B");
});

test("allows incomplete drafts and prevents publication of an active topic with a removed desk", () => {
  const value = initialKontak();
  value.desks = value.desks.filter(({ key }) => key !== "pmb");
  const draft = validateKontak(value);
  assert.equal(resolveKontak(draft).topics.some(({ key }) => key === "pmb"), false);
  assert.throws(() => validateKontak(value, { publish: true }), invalid("topics.0.desk"));
  value.topics[0].hidden = true;
  assert.doesNotThrow(() => validateKontak(value, { publish: true }));
});

test("validates unsafe links, malformed manual channels, and incompatible form limits", () => {
  const value = initialKontak();
  value.socials[0].href = "javascript:alert(1)";
  assert.throws(() => validateKontak(value), invalid("socials.0.href"));
  assert.equal(resolveKontak(value).socials.length, 2);
  value.socials[0].href = "https://www.instagram.com/sisforuisi";
  value.channels.whatsapp = { mode: "manual", value: "id 0812 3456 7890" };
  assert.throws(() => validateKontak(value, { publish: true }), invalid("channels.whatsapp.value"));
  value.channels.whatsapp.mode = "off";
  value.limits.message = 10;
  assert.throws(() => validateKontak(value), invalid("limits.minMessage"));
});

test("uses CMS subject, address, and letter template while preserving message text literally", () => {
  const { copy: { letter }, desks, topics } = initialKontak();
  letter.subject = "Permohonan {topic}";
  letter.date = "Kampus A, {date}";
  letter.body = "{desk}\n{dateLine}\n{message}\n{reply}";
  const date = new Date(2026, 11, 1, 12);
  const body = composeLetter({ copy: letter, desk: desks[0], topic: topics[0], name: " Nara ", role: "Alumni", email: "nara@example.com", message: "Informasi untuk {desk}", date });
  assert.equal(letterSubject(letter, topics[0]), "Permohonan Pendaftaran mahasiswa baru");
  assert.match(body, /^Panitia PMB UISI\nKampus A, 1 Desember 2026\nInformasi untuk \{desk\}\nAlumni · nara@example\.com$/);
});
