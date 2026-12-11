import { cssFontFamily } from "@/lib/contracts/css-font-family";
import { escapeHtml } from "@/lib/html-escape";

export { cssFontFamily };

export function signatureInlineStyle(scriptFont: string, tiltDeg: number): string {
  return `font-family:${scriptFont};transform:rotate(${tiltDeg}deg)`;
}

export function signatureTiltDeg(contractId: string | undefined, role: "employer" | "employee"): number {
  const seed = contractId ? `${contractId}:${role}` : role;
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  const n = Math.abs(h) % 11;
  return -5 - n;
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