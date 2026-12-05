import type { AssembledContract } from "@/lib/contracts/assemble";

/** PDF identique au HTML certifié (Playwright). */
export async function htmlToPdfBuffer(html: string): Promise<Buffer> {
  let browser: Awaited<ReturnType<Awaited<typeof import("playwright")>["chromium"]["launch"]>> | null = null;
  try {
    const { chromium } = await import("playwright");
    browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "12mm", right: "12mm", bottom: "14mm", left: "12mm" },
    });
    return Buffer.from(pdf);
  } finally {
    await browser?.close().catch(() => undefined);
  }
}

export async function renderPdfBuffer(assembled: AssembledContract): Promise<Buffer> {
  return htmlToPdfBuffer(assembled.html);
}