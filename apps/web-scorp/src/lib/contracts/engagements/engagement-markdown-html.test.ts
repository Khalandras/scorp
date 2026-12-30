import assert from "node:assert/strict";
import test from "node:test";
import {
  buildEngagementTocHtml,
  engagementSectionIdFromTitle,
  markdownSectionsToHtml,
} from "@/lib/contracts/engagements/engagement-markdown-html";

test("engagementSectionIdFromTitle numérote les articles", () => {
  assert.equal(engagementSectionIdFromTitle("1. Objet"), "article-1");
  assert.equal(engagementSectionIdFromTitle("3. Honoraires"), "article-3");
});

test("markdownSectionsToHtml transforme les listes et les ancres", () => {
  const md = `## 1. Objet

Intro **Client**.

- Premier point
- Deuxième point

## 2. Secret

Paragraphe simple.`;
  const html = markdownSectionsToHtml(md);
  assert.match(html, /id="article-1"/);
  assert.match(html, /<ul class="engagement-list">/);
  assert.match(html, /<li>Premier point<\/li>/);
  assert.match(html, /id="article-2"/);
});

test("buildEngagementTocHtml absent si moins de 3 sections", () => {
  const md = `## 1. A\n\nx\n\n## 2. B\n\ny`;
  assert.equal(buildEngagementTocHtml(md), "");
});

test("buildEngagementTocHtml avec liens internes", () => {
  const md = `## 1. A\n\nx\n\n## 2. B\n\ny\n\n## 3. C\n\nz`;
  const toc = buildEngagementTocHtml(md);
  assert.match(toc, /href="#article-1"/);
  assert.match(toc, /class="doc-toc"/);
});