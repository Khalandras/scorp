import sharp from "sharp";

export const FICHE_JPEG_GAME_WIDTH_PX = 1200;

/** Redimensionne le JPEG fiche empilé pour import en jeu (largeur fixe). */
export async function resizeFicheStackForGame(stacked: Buffer): Promise<Buffer> {
  return sharp(stacked)
    .resize({ width: FICHE_JPEG_GAME_WIDTH_PX, withoutEnlargement: true })
    .jpeg({ quality: 92 })
    .toBuffer();
}