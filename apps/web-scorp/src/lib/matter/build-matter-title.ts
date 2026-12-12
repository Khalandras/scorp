import { MatterOrigin, type MatterType } from "@khalandras/db-scorp";

export type MatterTitleContext = {
  origin: MatterOrigin;
  type: MatterType;
  clientName: string | null;
  procedureHint: string | null;
  pinLabels: string[];
  reportTitle: string | null;
  factsAt: Date | null;
  openedAt: Date;
  firstPresenceAt: Date | null;
};

/** Date courte en titre d'affaire : JJ/MM (sans année). */
function fmtDayFr(d: Date): string {
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" });
}

function referenceDate(ctx: MatterTitleContext): Date {
  return ctx.factsAt ?? ctx.firstPresenceAt ?? ctx.openedAt;
}

function shortHint(hint: string): string {
  const t = hint.trim();
  if (t.length <= 48) return t;
  return `${t.slice(0, 45)}…`;
}

export function buildMatterTitle(ctx: MatterTitleContext): string {
  const name = (ctx.clientName ?? "Dossier").trim() || "Dossier";
  const date = fmtDayFr(referenceDate(ctx));
  const pins = ctx.pinLabels.map((l) => l.trim()).filter(Boolean);

  if (ctx.origin === MatterOrigin.COMMIS_OFFICE && pins.length === 0) {
    const hint = ctx.procedureHint?.trim();
    if (hint) {
      return `${shortHint(hint)} · ${name} · ${date}`;
    }
    return `Commis · ${name} · ${date}`;
  }

  if (pins.length > 0) {
    const head = pins[0]!;
    const rest = pins.length > 1 ? (pins.length === 2 ? ` et al.` : ` (${pins.length} chefs)`) : "";
    return `${head}${rest} · ${name} · ${date}`;
  }

  const alt = ctx.reportTitle?.trim() || ctx.procedureHint?.trim();
  if (alt) {
    return `${shortHint(alt)} · ${name} · ${date}`;
  }

  if (ctx.origin === MatterOrigin.COMMIS_OFFICE) {
    return `Commis · ${name} · ${date}`;
  }

  return `${name} · ${date}`;
}