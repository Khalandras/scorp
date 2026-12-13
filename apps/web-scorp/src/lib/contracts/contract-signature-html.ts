import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { contractsContentRoot } from "@/lib/contracts/paths";
import { cssFontFamily } from "@/lib/contracts/css-font-family";
import { loadSignatureFontCatalog } from "@/lib/contracts/signature-fonts";

/** Valeur sûre pour attribut HTML style (guillemets simples sur le nom de famille). */
export const DEFAULT_SCRIPT_SIGNATURE_FONT = "'Caveat', cursive";

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fontFaceDataUrl(fileName: string): string | null {
  const file = path.join(contractsContentRoot(), "assets", "fonts", fileName);
  if (!fs.existsSync(file)) return null;
  const b64 = fs.readFileSync(file).toString("base64");
  return `url("data:font/woff2;base64,${b64}") format("woff2")`;
}

const UI_FONT_FILES: [string, string][] = [
  ["Orbitron", "orbitron-latin.woff2"],
  ["Cormorant Garamond", "cormorant-garamond-latin.woff2"],
  ["DM Sans", "dm-sans-latin.woff2"],
  ["JetBrains Mono", "jetbrains-mono-latin.woff2"],
  ["Caveat", "caveat-latin.woff2"],
];

function appendFontFace(faces: string[], family: string, file: string, weight = "400 700"): void {
  const src = fontFaceDataUrl(file);
  if (src) {
    faces.push(
      `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};font-display:swap;src:${src};}`,
    );
  }
}

export function buildFontFaceCss(opts?: { signatureFamilies?: string[] }): string {
  const faces: string[] = [];
  for (const [family, file] of UI_FONT_FILES) {
    appendFontFace(faces, family, file);
  }
  const seen = new Set(UI_FONT_FILES.map((p) => p[0]));
  const catalog = loadSignatureFontCatalog();

  const requested = opts?.signatureFamilies?.map((f) => f.trim()).filter(Boolean) ?? [];
  const scriptFamilies =
    requested.length > 0 ? requested : catalog.map((e) => e.family);

  const toEmbed = new Set<string>(scriptFamilies);
  if (toEmbed.size === 0) toEmbed.add("Caveat");

  for (const family of toEmbed) {
    if (seen.has(family)) continue;
    const entry = catalog.find((e) => e.family === family);
    const file = entry?.file ?? (family === "Caveat" ? "caveat-latin.woff2" : null);
    if (!file) continue;
    appendFontFace(faces, family, file, "400");
    seen.add(family);
  }

  if (requested.length === 0) {
    for (const entry of catalog) {
      if (seen.has(entry.family)) continue;
      appendFontFace(faces, entry.family, entry.file, "400");
      seen.add(entry.family);
    }
  }

  return faces.join("\n");
}

/** Métadonnées head pour chargement explicite avant raster PDF. */
export function signatureFontMetaTags(
  sigFonts: { employer: string; employee: string },
  employerUsesPng: boolean,
  escape: (s: string) => string,
): string {
  const json = escape(JSON.stringify(sigFonts));
  const pngMeta = employerUsesPng ? `<meta name="scorp-employer-sig-png" content="1"/>` : "";
  return `<meta name="scorp-signature-fonts" content="${json}"/>${pngMeta}`;
}

export { cssFontFamily };

export function signatureInlineStyle(scriptFont: string, tiltDeg: number): string {
  return `font-family:${scriptFont};transform:rotate(${tiltDeg}deg)`;
}

export function signatureTiltDeg(contractId: string | undefined, role: "employer" | "employee"): number {
  const seed = contractId ? `${contractId}:${role}` : role;
  const hex = createHash("sha256").update(seed).digest("hex").slice(0, 6);
  const n = Number.parseInt(hex, 16) % 11;
  return -5 - n;
}

export async function resolveUserSignatureBlock(
  userId: string,
  opts?: { role?: "employer" | "employee" },
): Promise<string> {
  const { scorpDb } = await import("@khalandras/db-scorp");
  const user = await scorpDb.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });
  if (!user?.profile) return "";
  const text = user.profile.signatureText?.trim() || user.profile.displayName;
  const font = cssFontFamily(user.profile.signatureFont || "Caveat");
  const title = user.profile.signatureTitle?.trim();
  const sig = renderTypographicSignature(text, font, {
    role: opts?.role ?? "employee",
  });
  if (!sig) return "";
  return `${sig}${title ? `<div class="muted" style="font-size:10px;margin-top:4px">${escapeHtml(title)}</div>` : ""}`;
}

export function renderTypographicSignature(
  name: string,
  scriptFont: string,
  opts?: { contractId?: string; role?: "employer" | "employee" },
): string {
  const trimmed = name.trim();
  if (!trimmed) return "";
  const role = opts?.role ?? "employee";
  const tilt = signatureTiltDeg(opts?.contractId, role);
  return `<span class="signature-script" style="${signatureInlineStyle(scriptFont, tilt)}">${escapeHtml(trimmed)}</span>`;
}