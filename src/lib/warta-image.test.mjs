import assert from "node:assert/strict";
import test from "node:test";
import { IMAGE_DESCRIPTION, insertWartaImage } from "./warta-image.js";

test("inserts a photo at the cursor without losing surrounding text", () => {
  const url = "/api/warta/media/123";
  const result = insertWartaImage("SebelumSesudah", 7, url);
  assert.equal(result.content, `Sebelum\n\n![${IMAGE_DESCRIPTION}](${url})\n\nSesudah`);
  assert.equal(result.content.slice(result.selection, result.selection + IMAGE_DESCRIPTION.length), IMAGE_DESCRIPTION);
  assert.equal(insertWartaImage("a".repeat(60000), 0, url), null);
});
