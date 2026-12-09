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

export function formatAudienceKitDiscordMemo(input: {
  matterNumber: string;
  matterTitle: string;
  clientName: string | null;
  jpegUrl: string;
  pleaFine?: number | null;
  trialFine?: number | null;
}): string {
  const lines = [
    `## Kit d'audience · ${input.matterNumber}`,
    input.matterTitle,
    input.clientName ? `Client : **${input.clientName}**` : "",
    "",
    `[JPEG kit](${input.jpegUrl})`,
  ].filter(Boolean);
  if (input.pleaFine != null || input.trialFine != null) {
    lines.push("");
    if (input.pleaFine != null) lines.push(`Transaction indicative : **${input.pleaFine} $**`);
    if (input.trialFine != null) lines.push(`Procès indicatif : **${input.trialFine} $**`);
  }
  lines.push("", "_Simulation interne Sinclair Corporation · Los Santos_");
  return lines.join("\n");
}