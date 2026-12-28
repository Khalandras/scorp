import { formatSaIbanDisplay } from "@/lib/banking/sa-iban";

/** IBAN affiché de la partie créancière lorsque `payerOrgId` règle les prestations. */
export function b2bCreditorIbanDisplay(
  payerOrgId: string,
  authorOrgId: string,
  params: Record<string, unknown>,
): string {
  const payIsAuthor = payerOrgId === authorOrgId;
  const key = payIsAuthor ? "partyBIban" : "partyAIban";
  const formattedKey = payIsAuthor ? "partyBIbanFormatted" : "partyAIbanFormatted";
  const fromFormatted = params[formattedKey];
  if (typeof fromFormatted === "string" && fromFormatted.trim()) return fromFormatted.trim();
  return formatSaIbanDisplay(String(params[key] ?? ""));
}