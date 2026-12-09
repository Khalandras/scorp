import { brand } from "@/content/brand";

export function buildEngagementTransmissionRecap(input: {
  title: string;
  clientLabel: string | null;
  version: number;
  siteHost: string;
}): string {
  const client = input.clientLabel?.trim() || "Structure mandante";
  return [
    `${brand.legalName}`,
    `Mandat : ${input.title}`,
    `Mandant : ${client}`,
    `Révision officielle n°${input.version} (image certifiée)`,
    `Document transmis via l'espace interne ${input.siteHost}.`,
    "",
    "Sinclair Corporation · Cabinet juridique & stratégique",
  ].join("\n");
}