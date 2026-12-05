import type { OrgThemeOverride } from "@/lib/contracts/contract-theme";

const BLOCKED_COLOR_KEYS = new Set(["paper", "ink", "inkMuted", "hudBand", "hudBandText"]);

export function validateOrgThemeOverride(input: unknown):
  | { ok: true; value: OrgThemeOverride }
  | { ok: false; error: string } {
  if (input === null || input === undefined) {
    return { ok: true, value: {} };
  }
  if (typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "invalid_json" };
  }
  const raw = input as Record<string, unknown>;
  const out: OrgThemeOverride = {};

  if (typeof raw.hideCabinetHud === "boolean") {
    out.hideCabinetHud = raw.hideCabinetHud;
  } else if (raw.hideCabinetHud !== undefined) {
    return { ok: false, error: "invalid_hideCabinetHud" };
  }

  if (raw.brand !== undefined) {
    if (typeof raw.brand !== "object" || raw.brand === null || Array.isArray(raw.brand)) {
      return { ok: false, error: "invalid_brand" };
    }
    const brand = raw.brand as Record<string, unknown>;
    const brandOut: NonNullable<OrgThemeOverride["brand"]> = {};
    if (typeof brand.sealText === "string") {
      brandOut.sealText = brand.sealText.slice(0, 200);
    }
    if (typeof brand.cabinetName === "string") {
      brandOut.cabinetName = brand.cabinetName.slice(0, 120);
    }
    if (Object.keys(brandOut).length) out.brand = brandOut;
  }

  if (raw.colors !== undefined) {
    if (typeof raw.colors !== "object" || raw.colors === null || Array.isArray(raw.colors)) {
      return { ok: false, error: "invalid_colors" };
    }
    const colors = raw.colors as Record<string, unknown>;
    const colorsOut: Record<string, string> = {};
    for (const [key, value] of Object.entries(colors)) {
      if (BLOCKED_COLOR_KEYS.has(key)) {
        return { ok: false, error: `color_blocked:${key}` };
      }
      if (typeof value === "string" && /^#[0-9a-fA-F]{3,8}$/.test(value)) {
        colorsOut[key] = value;
      }
    }
    if (Object.keys(colorsOut).length) out.colors = colorsOut;
  }

  return { ok: true, value: out };
}