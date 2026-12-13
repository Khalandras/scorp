import { escapeHtml } from "@/lib/contracts/contract-signature-html";

export function markdownSectionsToHtml(md: string): string {
  const chunks = md.split(/^## /m).filter(Boolean);
  const parts: string[] = [];
  for (const chunk of chunks) {
    const lines = chunk.split("\n");
    const title = lines[0]?.trim() ?? "";
    const body = lines.slice(1).join("\n").trim();
    const paragraphs = body
      .split(/\n\n+/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => {
        const trimmed = p.trim();
        if (trimmed.startsWith("<table")) return trimmed;
        const withBold = trimmed.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
        const withList = withBold.replace(/\n- /g, "<br/>• ");
        return `<p>${withList.replace(/\n/g, " ")}</p>`;
      });
    parts.push(`<section class="article"><h2>${escapeHtml(title)}</h2>${paragraphs.join("")}</section>`);
  }
  return parts.join("\n");
}