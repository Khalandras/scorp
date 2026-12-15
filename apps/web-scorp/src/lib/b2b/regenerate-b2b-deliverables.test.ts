import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));

test("pipeline B2B sans PDF certifié", () => {
  const src = fs.readFileSync(path.join(dir, "regenerate-b2b-deliverables.ts"), "utf8");
  assert.doesNotMatch(src, /htmlToPdfBuffer/);
  assert.doesNotMatch(src, /pdfStorageKey/);
});