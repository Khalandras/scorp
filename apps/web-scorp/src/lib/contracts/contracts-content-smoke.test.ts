import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { contractsContentRoot } from "@/lib/contracts/paths";

function walkMdFiles(dir: string, acc: string[] = []): string[] {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory() && name !== "assets") walkMdFiles(full, acc);
    else if (name.endsWith(".md")) acc.push(full);
  }
  return acc;
}

describe("contenu contrats", () => {
  it("ne contient pas C.T.S.A. ni le code San Andreas fictif", () => {
    const root = contractsContentRoot();
    const files = walkMdFiles(root);
    const hits: string[] = [];
    for (const file of files) {
      const text = fs.readFileSync(file, "utf8");
      if (/C\.T\.S\.A\.|Code du travail de San Andreas/i.test(text)) {
        hits.push(path.relative(root, file));
      }
    }
    assert.deepEqual(hits, []);
  });
});