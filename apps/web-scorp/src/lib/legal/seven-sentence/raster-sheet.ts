import { htmlToContractJpegPages } from "@/lib/contracts/render-raster";
import { resizeFicheStackForGame } from "@/lib/contracts/resize-fiche-jpeg";

export async function htmlToSentenceSheetJpeg(html: string): Promise<Buffer | null> {
  const raster = await htmlToContractJpegPages(html);
  if (!raster?.pages?.length) return null;
  const first = raster.pages[0]!;
  const resized = await resizeFicheStackForGame(first);
  return resized;
}