import assert from "node:assert/strict";
import test from "node:test";
import { categoryLabel, isBlockVisible, safeWartaImage, safeWartaLink, wartaConfig, wartaConfigErrors, wartaMediaId, wartaText } from "./warta-config.js";

test("urutan blok dan label kategori memakai kunci stabil", () => {
  const config = wartaConfig({
    blocks: [{ id: "banner", visible: false }, { id: "banner", visible: true }, { id: "unknown" }],
    rubricOrder: ["agenda", "agenda", "unknown", "berita"],
    rubrics: { berita: { categories: [{ key: "Kegiatan", label: "Liputan Kampus" }] } },
  });
  assert.deepEqual(config.blocks.map((block) => block.id), ["banner", "masthead", "index", "rubrics", "links"]);
  assert.equal(isBlockVisible(config, "banner"), false);
  assert.deepEqual(config.rubricOrder, ["agenda", "berita", "artikel"]);
  assert.equal(categoryLabel(config, "berita", "Kegiatan"), "Liputan Kampus");
  assert.equal(categoryLabel(config, "berita", "Kategori lama"), "Kategori lama");
});

test("tautan CMS, referensi gambar, dan template teks diperiksa", () => {
  assert.equal(safeWartaLink("/kontak#redaksi"), true);
  assert.equal(safeWartaLink("//example.com"), false);
  assert.equal(safeWartaLink("https://?"), false);
  assert.equal(safeWartaLink("javascript:alert(1)"), false);
  assert.equal(safeWartaImage("#agenda"), false);
  assert.equal(safeWartaImage("http://example.com/sampul.jpg"), true);
  assert.equal(wartaMediaId("/api/warta/media/2c7a2fb0-d9cf-4ca0-b597-af03946060ad"), "2c7a2fb0-d9cf-4ca0-b597-af03946060ad");
  assert.equal(wartaMediaId("/api/warta/media/2c7a2fb0-d9cf-4ca0-b597-af03946060ad?draf=1"), undefined);
  assert.equal(wartaText("{judul} ({jumlah})", { judul: "Agenda", jumlah: 0 }), "Agenda (0)");
  assert.equal(wartaConfig({ search: { emptyText: "" } }).search.emptyText, "");
  assert.ok(wartaConfigErrors({ closing: { links: [{ label: "Kontak", href: "//example.com" }] } }).closing);
});
