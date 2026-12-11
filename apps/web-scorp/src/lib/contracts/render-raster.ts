import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import type { Page } from "playwright";

const execFileAsync = promisify(execFile);

export type ContractRasterResult = {
  pages: Buffer[];
  pageCount: number;
  skippedMultiPage?: boolean;
};

export type ContractRasterFn = (html: string) => Promise<ContractRasterResult | null>;

async function rasterHtmlOnPage(page: Page, html: string): Promise<ContractRasterResult | null> {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "scorp-contract-"));
  try {
    const rasterProfileEarly =
      html.match(/name="scorp-raster-profile"\s+content="([^"]+)"/)?.[1] ?? "full";
    if (rasterProfileEarly === "discord-act") {
      await page.setViewportSize({ width: 900, height: 1400 });
    }
    await page.setContent(html, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(async () => {
      const meta = document.querySelector('meta[name="scorp-signature-fonts"]');
      if (!meta) return;
      let fonts: { employer?: string; employee?: string };
      try {
        fonts = JSON.parse(meta.getAttribute("content") ?? "{}") as {
          employer?: string;
          employee?: string;
        };
      } catch {
        return;
      }
      const employerPng = document.querySelector('meta[name="scorp-employer-sig-png"]');
      const loads: Promise<FontFace[]>[] = [];
      if (!employerPng && fonts.employer?.trim()) {
        loads.push(document.fonts.load(`32px "${fonts.employer.trim()}"`));
      }
      if (fonts.employee?.trim()) {
        loads.push(document.fonts.load(`32px "${fonts.employee.trim()}"`));
      }
      await Promise.all(loads);
    });
    const rasterProfile = await page.evaluate(() => {
      return (
        document.querySelector('meta[name="scorp-raster-profile"]')?.getAttribute("content") ?? "full"
      );
    });
    const margin =
      rasterProfile === "fiche"
        ? { top: "0", right: "0", bottom: "8mm", left: "0" }
        : rasterProfile === "discord-act"
          ? { top: "6mm", right: "6mm", bottom: "6mm", left: "6mm" }
          : { top: "12mm", right: "12mm", bottom: "14mm", left: "12mm" };
    const pdf =
      rasterProfile === "discord-act"
        ? await page.pdf({
            width: "900px",
            printBackground: true,
            margin,
          })
        : await page.pdf({
            format: "A4",
            printBackground: true,
            margin,
          });

    const pdfPath = path.join(tmpDir, "contract.pdf");
    await fs.writeFile(pdfPath, pdf);

    try {
      const outPrefix = path.join(tmpDir, "page");
      await execFileAsync("pdftoppm", ["-jpeg", "-jpegopt", "quality=92", "-r", "200", pdfPath, outPrefix]);
      const names = (await fs.readdir(tmpDir))
        .filter((n) => /^page-\d+\.jpg$/i.test(n))
        .sort((a, b) => {
          const na = Number(a.match(/\d+/)?.[0] ?? 0);
          const nb = Number(b.match(/\d+/)?.[0] ?? 0);
          return na - nb;
        });
      if (names.length === 0) throw new Error("pdftoppm_no_output");
      const pages: Buffer[] = [];
      for (const name of names) {
        pages.push(await fs.readFile(path.join(tmpDir, name)));
      }
      return { pages, pageCount: pages.length };
    } catch {
      const shot = await page.screenshot({ type: "jpeg", quality: 92, fullPage: true });
      return { pages: [Buffer.from(shot)], pageCount: 1, skippedMultiPage: true };
    }
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => undefined);
  }
}

/** Une session Chromium pour plusieurs HTML (regen fiche + complet). */
export async function withContractRasterBrowser<T>(
  fn: (raster: ContractRasterFn) => Promise<T>,
): Promise<T> {
  let browser: Awaited<ReturnType<Awaited<typeof import("playwright")>["chromium"]["launch"]>> | null = null;
  try {
    const { chromium } = await import("playwright");
    browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
    const page = await browser.newPage();
    const raster: ContractRasterFn = (html) => rasterHtmlOnPage(page, html);
    return await fn(raster);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[render-raster] chromium session failed:", msg);
    throw err;
  } finally {
    await browser?.close().catch(() => undefined);
  }
}

/** HTML → JPEG par page A4 (PDF Playwright + pdftoppm). */
export async function htmlToContractJpegPages(html: string): Promise<ContractRasterResult | null> {
  try {
    return await withContractRasterBrowser((raster) => raster(html));
  } catch {
    return null;
  }
}

/** @deprecated Utiliser htmlToContractJpegPages */
export async function htmlToJpegBuffer(html: string): Promise<Buffer | null> {
  const result = await htmlToContractJpegPages(html);
  return result?.pages[0] ?? null;
}