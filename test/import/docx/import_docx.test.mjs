import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import { docxToText } from "../../../src/document/import/docx.js";
import { text2lines } from "../../../src/util/generic.js";

test("Frankenstein DOCX preserves the TXT paragraphs", async () => {
  const [text, buffer] = await Promise.all([
    readFile("examples/import/Frankenstein.txt", "utf8"),
    readFile("examples/import/Frankenstein.docx"),
  ]);
  // Electron's IPC delivers binary file contents as a Uint8Array.
  const docx = await docxToText(new Uint8Array(buffer));
  const lines = text2lines(docx);

  // This fixture was exported from MaweJS as RTF, then saved as DOCX.
  // The export added a title page and changed quotation mark styles.
  assert.deepEqual(lines.slice(0, 3), [
    "Mary Shelley",
    "Frankenstein",
    "The Modern Prometheus",
  ]);

  const expected = normalizeParagraphs(text2lines(text));
  const actual = normalizeParagraphs(lines.slice(3));

  assert.equal(expected.length, 849, "TXT fixture paragraph count");
  assert.equal(actual.length, expected.length, "DOCX paragraph count");
  for (let index = 0; index < expected.length; index++) {
    assert.equal(actual[index], expected[index], `Paragraph ${index + 1}`);
  }
});

function normalizeParagraphs(lines) {
  return lines.filter(line => line.length).map(line => line
    .replaceAll(/[‘’]/g, "'")
    .replaceAll(/[“”„‟«»〝〞〟＂]/g, '"')
    .replaceAll(/[\p{Dash_Punctuation}−]/gu, "-"));
}
