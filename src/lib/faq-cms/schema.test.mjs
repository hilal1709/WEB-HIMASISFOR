import assert from "node:assert/strict";
import { test } from "node:test";
import { faqHref, initialFaq, resolveFaq, validateFaq } from "./schema.js";

test("accepts new contact desk keys and the general contact option", () => {
  const value = initialFaq();
  value.settings.defaultDesk = "";
  value.drawers[0].desk = "meja-layanan-kampus";
  const saved = validateFaq(value, { publish: true });
  assert.equal(saved.settings.defaultDesk, "");
  assert.equal(saved.drawers[0].desk, "meja-layanan-kampus");
});

test("imports the old introduction, question overrides, and extra links with stable slugs", () => {
  const value = initialFaq({
    content: "Pengantar baru format lama yang sudah dipakai di halaman publik.",
    data: JSON.stringify({
      cards: [{ slug: "rps", a: "Baca RPS resmi.", personas: ["mahasiswa", "all"] }],
      extra: [
        { slug: "rujukan-anyar", drawer: "kuliah", q: "Pertanyaan tambahan?", a: "Jawaban tambahan.", source: { href: "/curiculum", label: "RPS baru" } },
        { slug: "rujukan-anyar", drawer: "kuliah", q: "Pertanyaan yang lain?", a: "Jawaban yang lain." },
      ],
    }),
  });
  const data = resolveFaq(validateFaq(value, { publish: true }));
  assert.match(data.copy.hero.intro, /Pengantar baru/);
  const rps = data.cards.find(({ slug }) => slug === "rps");
  assert.equal(rps.a, "Baca RPS resmi.");
  assert.equal(rps.sample, false);
  assert.deepEqual(rps.personas, ["mahasiswa"]);
  const extra = data.cards.find(({ slug }) => slug === "rujukan-anyar");
  assert.equal(extra.callNo, "FAQ·KUL·04");
  assert.equal(extra.source.href, "/curiculum");
  assert.ok(data.cards.some(({ slug }) => slug === "rujukan-anyar-2"));
});

test("published removals, hidden groups, order, and intentionally blank text are respected", () => {
  const value = initialFaq();
  value.copy.hero.intro = "";
  value.hints = [];
  value.references = [];
  value.settings.showClosing = false;
  value.drawers.reverse();
  value.drawers[0].hidden = true;
  value.cards[0].hidden = true;
  value.personas[0].hidden = true;
  const data = resolveFaq(validateFaq(value, { publish: true }));
  assert.equal(data.copy.hero.intro, "");
  assert.deepEqual(data.hints, []);
  assert.deepEqual(data.references, []);
  assert.equal(data.drawers[0].key, "karier");
  assert.ok(!data.cards.some(({ slug }) => slug === "jurusan-sekolah"));
  assert.ok(!data.cards.some(({ drawer }) => drawer === "kampus"));
  assert.ok(!data.personas.some(({ key }) => key === "camaba"));
  value.drawers = [];
  value.personas = [];
  value.cards = [];
  const empty = resolveFaq(validateFaq(value, { publish: true }));
  assert.deepEqual(empty.cards, []);
  assert.deepEqual(empty.drawers, []);
});

test("incomplete drafts can be edited and previewed; publication checks content and references", () => {
  const value = initialFaq();
  value.cards[0].a = "";
  const draft = resolveFaq(validateFaq(value));
  assert.equal(draft.cards.length, value.cards.length - 1);
  assert.throws(() => validateFaq(value, { publish: true }), { path: "cards.0.a" });
  value.cards[0].a = "Sudah dijawab.";
  value.cards[1].q = value.cards[0].q.toUpperCase().replace(/\?/g, " !").replace(/ /g, "  ");
  assert.throws(() => validateFaq(value, { publish: true }), { path: "cards.1.q" });
  value.cards[1].hidden = true;
  assert.doesNotThrow(() => validateFaq(value, { publish: true }));
  value.cards[1].drawer = "topik-dihapus";
  assert.throws(() => validateFaq(value), { path: "cards.1.drawer" });
});

test("filters invalid draft destinations and requires a question token in the published clipboard template", () => {
  const value = initialFaq();
  value.cards[0].source.href = "//invalid.example";
  value.drawers[0].contactHref = "javascript:void(0)";
  const preview = resolveFaq(validateFaq(value));
  assert.equal(preview.cards[0].source, null);
  assert.equal(preview.drawers[0].contactHref, "");
  assert.throws(() => validateFaq(value, { publish: true }), { path: "drawers.0.contactHref" });
  value.drawers[0].contactHref = "/kontak#surat";
  assert.throws(() => validateFaq(value, { publish: true }), { path: "cards.0.source.href" });
  value.cards[0].source.href = "https://example.com/rujukan";
  value.copy.ask.template = "Pertanyaan untuk {desk}";
  assert.throws(() => validateFaq(value, { publish: true }), { path: "copy.ask.template" });
  assert.equal(faqHref("#katalog"), "#katalog");
  assert.equal(faqHref("https://a:b@example.com"), "");
});
