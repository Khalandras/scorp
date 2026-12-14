import { brand } from "@/content/brand";

export function buildEngagementTransmissionRecap(input: {
  title: string;
  clientLabel: string | null;
  version: number;
  siteHost: string;
  sharePageUrl?: string | null;
  printerUrl?: string | null;
}): string {
  const client = input.clientLabel?.trim() || "Structure mandante";
  const lines = [
    `${brand.legalName}`,
    `Mandat : ${input.title}`,
    `Mandant : ${client}`,
    `Révision officielle n°${input.version} (image certifiée)`,
    `Document transmis via l'espace interne ${input.siteHost}.`,
  ];
  if (input.printerUrl?.trim()) {
    lines.push(`Lien imprimante (URL complète) : ${input.printerUrl.trim()}`);
  } else if (input.sharePageUrl?.trim()) {
    lines.push(`Lien : ${input.sharePageUrl.trim()}`);
  }
  lines.push("", "Sinclair Corporation · Cabinet juridique & stratégique");
  return lines.join("\n");
}