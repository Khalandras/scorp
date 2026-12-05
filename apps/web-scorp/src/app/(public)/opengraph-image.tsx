import { renderScorpOgCard } from "@/lib/og-card";

export const alt = "S·CORP., Sinclair Corporation à Los Santos";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  return renderScorpOgCard();
}
