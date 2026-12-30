import { escapeHtml } from "@/lib/contracts/contract-signature-html";

export function engagementSectionIdFromTitle(title: string): string {
  const numbered = title.match(/^(\d+)\./);
  if (numbered) return `article-${numbered[1]}`;
  const slug = title
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug ? `article-${slug}` : "article-section";
}

export function listEngagementSectionTitles(md: string): string[] {
  return md
    .split(/^## /m)
    .filter(Boolean)
    .map((chunk) => chunk.split("\n")[0]?.trim() ?? "")
    .filter(Boolean);
}

function inlineBold(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
}

function paragraphBlockToHtml(block: string): string {
  const trimmed = block.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("<table") || trimmed.startsWith("<ul") || trimmed.startsWith("<div")) {
    return trimmed;
  }

  const lines = trimmed.split("\n").map((l) => l.trim());
  const bulletLines = lines.filter(Boolean);
  if (bulletLines.length > 0 && bulletLines.every((l) => l.startsWith("- "))) {
    const items = bulletLines.map((l) => `<li>${inlineBold(l.slice(2))}</li>`);
    return `<ul class="engagement-list">${items.join("")}</ul>`;
  }

  const withBold = inlineBold(trimmed);
  return `<p>${withBold.replace(/\n/g, " ")}</p>`;
}

export function markdownSectionsToHtml(md: string): string {
  const chunks = md.split(/^## /m).filter(Boolean);
  const parts: string[] = [];
  for (const chunk of chunks) {
    const lines = chunk.split("\n");
    const title = lines[0]?.trim() ?? "";
    const body = lines.slice(1).join("\n").trim();
    const sectionId = engagementSectionIdFromTitle(title);
    const paragraphs = body
      .split(/\n\n+/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map(paragraphBlockToHtml);
    parts.push(
      `<section class="article" id="${escapeHtml(sectionId)}"><h2>${escapeHtml(title)}</h2>${paragraphs.join("")}</section>`,
    );
  }
  return parts.join("\n");
}

export function buildEngagementTocHtml(md: string): string {
  const titles = listEngagementSectionTitles(md);
  if (titles.length < 3) return "";
  const items = titles.map((title) => {
    const id = engagementSectionIdFromTitle(title);
    return `<li><a href="#${escapeHtml(id)}">${escapeHtml(title)}</a></li>`;
  });
  return `<nav class="doc-toc" aria-label="Sommaire"><p class="doc-toc__title">Sommaire</p><ol>${items.join("")}</ol></nav>`;
}