import { htmlToContractJpegPages } from "@/lib/contracts/render-raster";

const DISCORD_ACT_VIEWPORT_WIDTH = 900;

function usesDiscordActProfile(html: string): boolean {
  return /scorp-raster-profile" content="discord-act"/i.test(html);
}

/** Capture pleine page 900px pour actes ; repli PDF multi-pages si Playwright indisponible. */
export async function htmlToDiscordActScreenshotBuffers(html: string): Promise<Buffer[] | null> {
  if (!usesDiscordActProfile(html)) {
    const raster = await htmlToContractJpegPages(html);
    return raster?.pages?.length ? raster.pages : null;
  }

  try {
    const { chromium } = await import("playwright");
    const browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
    try {
      const page = await browser.newPage();
      await page.setViewportSize({ width: DISCORD_ACT_VIEWPORT_WIDTH, height: 800 });
      await page.emulateMedia({ media: "screen" });
      await page.setContent(html, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      const shot = await page.screenshot({ type: "jpeg", quality: 92, fullPage: true });
      return [Buffer.from(shot)];
    } finally {
      await browser.close().catch(() => undefined);
    }
  } catch {
    const raster = await htmlToContractJpegPages(html);
    if (!raster?.pages?.length) return null;
    return raster.pages;
  }
}