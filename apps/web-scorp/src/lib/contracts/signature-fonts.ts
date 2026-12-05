import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { ContractPayload } from "@/lib/contracts/types";
import { contractsContentRoot } from "@/lib/contracts/paths";

export type SignatureFontEntry = { id: string; family: string; file: string };

export type SignatureFontPick = { employer: string; employee: string };

function catalogPath(): string {
  return path.join(contractsContentRoot(), "signature-fonts.json");
}

export function loadSignatureFontCatalog(): SignatureFontEntry[] {
  const raw = JSON.parse(fs.readFileSync(catalogPath(), "utf8")) as { fonts: SignatureFontEntry[] };
  return raw.fonts.filter((f) => {
    const file = path.join(contractsContentRoot(), "assets", "fonts", f.file);
    return fs.existsSync(file);
  });
}

function pickIndex(seed: string, count: number): number {
  if (count <= 1) return 0;
  const hex = createHash("sha256").update(seed).digest("hex").slice(0, 8);
  const n = Number.parseInt(hex, 16);
  return n % count;
}

export function pickSignatureFonts(contractId: string): SignatureFontPick {
  const fonts = loadSignatureFontCatalog();
  if (fonts.length === 0) {
    return { employer: "Caveat", employee: "Caveat" };
  }
  const e = fonts[pickIndex(`${contractId}:employer`, fonts.length)]!;
  let f = fonts[pickIndex(`${contractId}:employee`, fonts.length)]!;
  if (fonts.length > 1 && f.id === e.id) {
    f = fonts[(pickIndex(`${contractId}:employee`, fonts.length) + 1) % fonts.length]!;
  }
  return { employer: e.family, employee: f.family };
}

export function applySignatureFontsToPayload(
  contractId: string,
  payload: ContractPayload,
): ContractPayload {
  const pick = pickSignatureFonts(contractId);
  return {
    ...payload,
    meta: {
      ...payload.meta,
      signatureFonts: pick,
    },
  };
}

export function signatureFontsFromPayload(payload: ContractPayload): SignatureFontPick {
  const raw = payload.meta?.signatureFonts as SignatureFontPick | undefined;
  if (raw?.employer && raw?.employee) return raw;
  return { employer: "Caveat", employee: "Caveat" };
}