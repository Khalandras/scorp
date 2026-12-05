import { formatCustodyMinutes, formatFine } from "@/lib/legal/seven-sentence/format";
import type { SentenceComputeResult } from "@/lib/legal/seven-sentence/types";
import { TIER_LABELS } from "@/lib/legal/seven-sentence/types";
import { sentenceDiscordTitle } from "@/content/facade-sentence";
import { SEVEN_CODES_SHEET_LINK_LABEL, SEVEN_CODES_SPREADSHEET_URL } from "@/content/seven-legal";

export function buildSentenceDiscordMarkdown(result: SentenceComputeResult): string {
  const lines = result.lines
    .map((l) => {
      const ag = l.aggravantLabels.length ? ` (+ ${l.aggravantLabels.join(", ")})` : "";
      const qty = l.qty > 1 ? ` ×${l.qty}` : "";
      const palier = TIER_LABELS[l.selectedTier];
      return `- **${l.article}** ${l.label}${qty}${ag} · **${palier}** ${formatFine(l.retainedFine)} / ${formatCustodyMinutes(l.retainedCustodyMinutes)}`;
    })
    .join("\n");

  const flags: string[] = [];
  if (result.flags.judgeRequired) flags.push("Juge requis (indicatif)");
  if (result.flags.prosecutorConsultation) flags.push("Consultation procureur possible");

  return `## ${sentenceDiscordTitle}

${lines || "_Aucun chef_"}

**Total retenu** · ${formatFine(result.retainedFine)} · ${formatCustodyMinutes(result.retainedCustodyMinutes)}
${flags.length ? `\n> ${flags.join(" · ")}\n` : ""}
_${result.disclaimer}_

[${SEVEN_CODES_SHEET_LINK_LABEL}](${SEVEN_CODES_SPREADSHEET_URL})`;
}