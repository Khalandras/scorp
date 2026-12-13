import sharp from "sharp";

/** Largeur cible fiche en jeu (~A4 à 240 dpi, sous la limite texture 2048). */
export const FICHE_JPEG_GAME_WIDTH_PX = 1984;

/** Redimensionne le JPEG fiche empilé pour import en jeu (largeur fixe). */
export async function resizeFicheStackForGame(stacked: Buffer): Promise<Buffer> {
  return sharp(stacked)
    .resize({
      width: FICHE_JPEG_GAME_WIDTH_PX,
      withoutEnlargement: true,
      kernel: sharp.kernel.lanczos3,
    })
    .jpeg({ quality: 94, mozjpeg: true })
    .toBuffer();
}