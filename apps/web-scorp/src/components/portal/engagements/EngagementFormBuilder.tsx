"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatSaIbanDisplay } from "@/lib/banking/sa-iban";
import { facadePortalContracts } from "@/content/facade";
import { formatUsd } from "@/content/honoraires";
import { inKindPresetsForSector } from "@/lib/contracts/engagements/engagement-inkind-sector-presets";
import type {
  BillingCadence,
  InKindBenefit,
  InKindBenefitCategory,
  PaymentScheduleInstallment,
} from "@/lib/contracts/engagements/engagement-params-base";
import {
  applyProBonoFinancialDefaults,
  grossPackageTotalFromParams,
  inKindCategoryLabelFr,
  netFinancialTotalFromParams,
  packageTotalFromParams,
  paymentSchedulePercentSum,
} from "@/lib/contracts/engagements/engagement-params-base";
import { AutoHeightIframe } from "@/components/portal/AutoHeightIframe";
import {
  PortalSplitPreviewShell,
  useSplitPreviewPane,
} from "@/components/portal/PortalSplitPreviewTabs";
import { EngagementAttachOrg } from "@/components/portal/engagements/EngagementAttachOrg";
import { EngagementDeletePanel } from "@/components/portal/engagements/EngagementDeletePanel";
import { EngagementMatterPicker } from "@/components/portal/engagements/EngagementMatterPicker";
import { portalEngagementMandatJpegUrl } from "@/lib/contracts/engagements/engagement-render-storage";
import { balancePaymentSchedulePercents } from "@/lib/engagements/engagement-publish-validation";
import { cssFontFamily, renderTypographicSignature } from "@/lib/contracts/signature-script-html";
import { PortalExportOverlay } from "@/components/motion/PortalExportOverlay";
import { RevisionCompareDrawer } from "@/components/portal/RevisionCompareDrawer";
import { ClausePlaybookDrawer } from "@/components/portal/ClausePlaybookDrawer";
import { DeliverableJpegPanel } from "@/components/portal/DeliverableJpegPanel";

type FieldDef = { type: string; label: string; hint?: string };
type FieldGroup = { label: string; fields: string[] };
type ModuleDef = { label: string; hint: string };
type CatalogTemplate = {
  id: string;
  title: string;
  formHint?: string;
  fieldGroups: FieldGroup[];
};
type LineItem = { id: string; label: string; amountUsd: number };

type OrgLink = {
  id: string;
  displayName: string;
  legalName: string;
  representativeName: string;
  defaultSectorId?: string | null;
};

type PackRow = { id: string; title: string; description?: string };

/** Aligné sur --portal-preview-stage-min-h (viewport éditeur). */
const ENGAGEMENT_PREVIEW_MIN_HEIGHT_PX = 560;

const FINANCIAL_FIELDS_HIDDEN_FOR_PRO_BONO = new Set([
  "palierId",
  "lineItems",
  "packageTotalOverride",
  "remiseUsd",
  "billingCadence",
  "paymentSchedule",
  "echeancierAcomptePct",
  "echeancierSoldeLabel",
  "latePaymentPercentPerDay",
  "latePaymentGraceDays",
  "inKindBenefits",
]);

type Props = {
  engagementId: string;
  templateId: string;
  initialParams: Record<string, unknown>;
  initialUpdatedAt?: string;
  initialMatterId?: string | null;
  initialMatterLabel?: string | null;
  catalogPacks?: PackRow[];
  templateMeta: CatalogTemplate;
  fieldDefs: Record<string, FieldDef>;
  moduleKeys: string[];
  moduleDefs: Record<string, ModuleDef>;
  organization: OrgLink | null;
  isOrphan: boolean;
  showStaffOrgLink?: boolean;
  canDelete?: boolean;
  deleteConfirmLabel?: string;
  deleteRedirectHref?: string;
  initialStatus?: string;
  initialHostedPublicUrl?: string | null;
  initialSharePageUrl?: string | null;
  initialPrinterUrl?: string | null;
  initialPublicMandatJpegUrl?: string | null;
  signatureFonts?: { family: string }[];
  cabinetOfficialSignature?: {
    text: string;
    font: string;
    title: string;
  } | null;
};

function FieldHint({ text }: { text?: string }) {
  if (!text) return null;
  return <p className="text-xs leading-relaxed text-[var(--scorp-muted)]">{text}</p>;
}

function JpegLinkRow({ href, raw, onCopied }: { href: string; raw: string; onCopied: () => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className="rounded border border-[var(--scorp-gold)]/40 px-2 py-1 text-white hover:bg-white/5"
        onClick={() => void navigator.clipboard.writeText(raw).then(onCopied)}
      >
        Copier le lien
      </button>
      <a className="scorp-link self-center" href={href} target="_blank" rel="noreferrer">
        Ouvrir JPEG
      </a>
    </div>
  );
}

export function EngagementFormBuilder({
  engagementId,
  templateId,
  initialParams,
  initialUpdatedAt,
  initialMatterId = null,
  initialMatterLabel = null,
  catalogPacks = [],
  templateMeta,
  fieldDefs,
  moduleKeys,
  moduleDefs,
  organization,
  isOrphan,
  showStaffOrgLink = false,
  canDelete,
  deleteConfirmLabel,
  deleteRedirectHref,
  initialStatus = "DRAFT",
  initialHostedPublicUrl = null,
  initialSharePageUrl = null,
  initialPrinterUrl = null,
  initialPublicMandatJpegUrl = null,
  signatureFonts = [],
  cabinetOfficialSignature = null,
}: Props) {
  const [splitPane, setSplitPane] = useSplitPreviewPane();
  const [params, setParams] = useState<Record<string, unknown>>(initialParams);
  const [matterId, setMatterId] = useState<string | null>(initialMatterId ?? null);
  const [matterLabel, setMatterLabel] = useState<string | null>(initialMatterLabel);
  const [updatedAt, setUpdatedAt] = useState(initialUpdatedAt ?? "");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error" | "stale">("idle");
  const [status, setStatus] = useState(initialStatus);
  const [hostedPublicUrl, setHostedPublicUrl] = useState<string | null>(initialHostedPublicUrl);
  const [sharePageUrl, setSharePageUrl] = useState<string | null>(initialSharePageUrl);
  const [printerUrl, setPrinterUrl] = useState<string | null>(initialPrinterUrl);
  const [publicMandatJpegUrl, setPublicMandatJpegUrl] = useState<string | null>(
    initialPublicMandatJpegUrl,
  );
  const [patronPreviewUrl, setPatronPreviewUrl] = useState<string | null>(null);
  const [copyHint, setCopyHint] = useState<string | null>(null);
  const [busy, setBusy] = useState<"save" | "jpeg" | "finalize" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewHtml, setPreviewHtml] = useState<string>("");
  const [lastJpegUrl, setLastJpegUrl] = useState<string | null>(null);
  const [transmissionRecap, setTransmissionRecap] = useState<string | null>(null);
  const [packConfirm, setPackConfirm] = useState<{ packId: string; mode: "merge" | "replace_financials" } | null>(
    null,
  );
  const previewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const paramsRef = useRef(params);
  const matterIdRef = useRef(matterId);
  const updatedAtRef = useRef(updatedAt);
  paramsRef.current = params;
  matterIdRef.current = matterId;
  updatedAtRef.current = updatedAt;
  const [revisions, setRevisions] = useState<
    { version: number; generatedAt: string; paramsHash: string }[]
  >([]);

  const loadRevisions = useCallback(async () => {
    const res = await fetch(`/api/portal/engagements/${engagementId}/revisions`);
    if (!res.ok) return;
    const data = (await res.json()) as { revisions: typeof revisions };
    setRevisions(data.revisions ?? []);
  }, [engagementId]);

  useEffect(() => {
    void loadRevisions();
  }, [loadRevisions]);

  const paramsForTotals = useMemo(
    () => ({ ...params, templateId }) as unknown as Parameters<typeof packageTotalFromParams>[0],
    [params, templateId],
  );

  const computedGross = useMemo(() => grossPackageTotalFromParams(paramsForTotals), [paramsForTotals]);
  const computedNet = useMemo(() => netFinancialTotalFromParams(paramsForTotals), [paramsForTotals]);
  const computedTotal = computedGross;

  const isFinal = status === "FINAL";

  const showEngagementIbanWarning =
    !isFinal && !formatSaIbanDisplay(String(params.cabinetIban ?? ""));

  const paymentPercentWarn = useMemo(() => {
    const sum = paymentSchedulePercentSum(paramsForTotals);
    const schedule = (params.paymentSchedule as PaymentScheduleInstallment[]) ?? [];
    if (!schedule.some((r) => r.kind === "percent")) return null;
    if (Math.abs(sum - 100) > 0.01) {
      return `Les tranches en % totalisent ${sum} % (attendu : 100 %).`;
    }
    return null;
  }, [paramsForTotals, params.paymentSchedule]);

  const refreshPreview = useCallback(async () => {
    const res = await fetch(`/api/portal/engagements/${engagementId}/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ params }),
    });
    if (!res.ok) return;
    setPreviewHtml(await res.text());
  }, [engagementId, params]);

  useEffect(() => {
    if (previewTimer.current) clearTimeout(previewTimer.current);
    previewTimer.current = setTimeout(() => {
      void refreshPreview();
    }, 600);
    return () => {
      if (previewTimer.current) clearTimeout(previewTimer.current);
    };
  }, [refreshPreview]);

  const useTotalOverride = params.packageTotalOverride != null;
  const proBonoActive = params.proBono === true;

  const persistDraft = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setBusy("save");
      setSaveStatus("saving");
      setError(null);
      try {
        const res = await fetch(`/api/portal/engagements/${engagementId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            params: paramsRef.current,
            matterId: matterIdRef.current,
            syncMatterRef: true,
            clientUpdatedAt: updatedAtRef.current || undefined,
          }),
        });
        if (res.status === 409) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          if (data.error === "stale_draft") {
            setSaveStatus("stale");
            setError("Conflit de sauvegarde. Rechargez la page.");
            return false;
          }
        }
        if (!res.ok) {
          setSaveStatus("error");
          setError("Sauvegarde impossible.");
          return false;
        }
        const data = (await res.json()) as { engagement?: { updatedAt?: string } };
        if (data.engagement?.updatedAt) {
          setUpdatedAt(data.engagement.updatedAt);
        }
        setSaveStatus("saved");
        return true;
      } finally {
        if (!opts?.silent) setBusy(null);
      }
    },
    [engagementId],
  );

  useEffect(() => {
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => {
      void persistDraft({ silent: true });
    }, 1200);
    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    };
  }, [params, matterId, persistDraft]);

  async function save() {
    await persistDraft();
  }

  async function applyPack(packId: string, mode: "merge" | "replace_financials", confirmOverwrite?: boolean) {
    setError(null);
    const res = await fetch(`/api/portal/engagements/${engagementId}/apply-pack`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ packId, mode, confirmOverwrite }),
    });
    if (res.status === 409) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (data.error === "confirm_required") {
        setPackConfirm({ packId, mode });
        return;
      }
    }
    if (!res.ok) {
      setError("Application du pack impossible.");
      return;
    }
    const data = (await res.json()) as { engagement: { params: Record<string, unknown>; updatedAt?: string } };
    setParams(data.engagement.params);
    if (data.engagement.updatedAt) setUpdatedAt(data.engagement.updatedAt);
    setPackConfirm(null);
  }

  async function finalizeMandat() {
    if (isOrphan || isFinal) return;
    if (revisions.length < 1) {
      setError("Générez au moins une révision JPEG avant de valider le mandat.");
      return;
    }
    if (paymentPercentWarn) {
      setError("Corrigez l'échéancier à 100 % avant la validation.");
      return;
    }
    if (!window.confirm("Valider le mandat en statut FINAL ? Les paramètres seront figés.")) return;
    setBusy("finalize");
    setError(null);
    try {
      const ok = await persistDraft({ silent: true });
      if (!ok) return;
      const res = await fetch(`/api/portal/engagements/${engagementId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "FINAL", clientUpdatedAt: updatedAtRef.current || undefined }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
        engagement?: { status: string; updatedAt: string; hostedPublicUrl?: string | null };
      };
      if (!res.ok) {
        setError(data.message ?? data.error ?? "Validation impossible.");
        return;
      }
      if (data.engagement) {
        setStatus(data.engagement.status);
        if (data.engagement.updatedAt) setUpdatedAt(data.engagement.updatedAt);
        if (data.engagement.hostedPublicUrl) {
          setHostedPublicUrl(data.engagement.hostedPublicUrl);
          setPrinterUrl(data.engagement.hostedPublicUrl);
        }
        if (data.engagement.status === "FINAL") {
          const origin = window.location.origin;
          setSharePageUrl(`${origin}/m/${encodeURIComponent(engagementId)}`);
          setPublicMandatJpegUrl(
            `${origin}/api/public/engagements/${encodeURIComponent(engagementId)}/mandat.jpg`,
          );
        }
      }
    } finally {
      setBusy(null);
    }
  }

  async function createPatronPreviewLink() {
    if (isOrphan || isFinal) return;
    setError(null);
    const res = await fetch(`/api/portal/engagements/${engagementId}/preview-invite`, {
      method: "POST",
    });
    const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
    if (!res.ok || !data.url) {
      setError(data.error === "organization_required" ? "Rattachez une entreprise." : "Lien patron impossible.");
      return;
    }
    setPatronPreviewUrl(data.url);
    await navigator.clipboard.writeText(data.url);
    setCopyHint("Lien patron copié.");
  }

  async function generateJpeg(download: boolean) {
    if (isOrphan) {
      setError("Rattachez une entreprise avant de générer le JPEG.");
      return;
    }
    setBusy("jpeg");
    setError(null);
    try {
      const ok = await persistDraft({ silent: true });
      if (!ok) return;
      if (paymentPercentWarn) {
        setError("Corrigez l'échéancier à 100 % avant la révision officielle.");
        return;
      }
      const res = await fetch(`/api/portal/engagements/${engagementId}/jpeg?force=1`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        setError(data.message ?? "Génération impossible.");
        return;
      }
      const data = (await res.json()) as {
        jpegUrl?: string;
        version?: number;
        unchanged?: boolean;
        transmissionRecap?: string;
        sharePageUrl?: string | null;
        hostedPublicUrl?: string | null;
        publicMandatJpegUrl?: string | null;
        printerUrl?: string | null;
      };
      if (data.transmissionRecap) setTransmissionRecap(data.transmissionRecap);
      if (data.sharePageUrl) setSharePageUrl(data.sharePageUrl);
      if (data.hostedPublicUrl) setHostedPublicUrl(data.hostedPublicUrl);
      if (data.publicMandatJpegUrl) setPublicMandatJpegUrl(data.publicMandatJpegUrl);
      if (data.printerUrl) setPrinterUrl(data.printerUrl);
      const url = data.jpegUrl ?? portalEngagementMandatJpegUrl(engagementId);
      if (url) setLastJpegUrl(url);
      if (download && url) {
        const a = document.createElement("a");
        a.href = url;
        a.download = `${templateId}-${String(params.contractDate ?? "draft")}.jpg`;
        a.click();
      }
      await loadRevisions();
    } finally {
      setBusy(null);
    }
  }

  function setField(key: string, value: unknown) {
    setParams((p) => ({ ...p, [key]: value }));
  }

  function moduleLabel(key: string): string {
    return moduleDefs[key]?.label ?? key;
  }

  function renderField(key: string) {
    const def = fieldDefs[key];
    if (!def) return null;
    if (proBonoActive && FINANCIAL_FIELDS_HIDDEN_FOR_PRO_BONO.has(key)) return null;
    const label = def.label;

    if (def.type === "boolean") {
      const checked = params[key] === true;
      return (
        <label
          key={key}
          className="flex cursor-pointer items-start gap-2 text-sm sm:col-span-2"
        >
          <input
            type="checkbox"
            className="mt-1"
            disabled={isFinal}
            checked={checked}
            onChange={(e) => {
              if (e.target.checked) {
                setParams((p) => applyProBonoFinancialDefaults({ ...p }));
              } else {
                setField("proBono", false);
              }
            }}
          />
          <span>
            <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
            <FieldHint text={def.hint} />
          </span>
        </label>
      );
    }

    if (def.type === "date") {
      return (
        <label key={key} className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
          <input
            type="date"
            value={String(params[key] ?? "")}
            onChange={(e) => setField(key, e.target.value)}
          />
        </label>
      );
    }
    if (def.type === "textarea") {
      return (
        <label key={key} className="flex flex-col gap-1 text-sm sm:col-span-2">
          <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
          <FieldHint text={def.hint} />
          <textarea
            rows={3}
            value={String(params[key] ?? "")}
            onChange={(e) => setField(key, e.target.value)}
          />
        </label>
      );
    }
    if (def.type === "signature_font" && signatureFonts.length > 0) {
      const fontFamily = String(params[key] ?? "Caveat");
      const sigFont = cssFontFamily(fontFamily);
      const previewName = String(params.clientRepresentativeName ?? "").trim() || "Signataire";
      return (
        <div key={key} className="flex flex-col gap-2 text-sm sm:col-span-2">
          <div>
            <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
            <FieldHint text={def.hint} />
          </div>
          <select
            className="rounded border border-[var(--scorp-border)] bg-transparent px-2 py-2 text-white"
            disabled={isFinal}
            value={fontFamily}
            onChange={(e) => setField(key, e.target.value)}
          >
            {signatureFonts.map((f) => (
              <option key={f.family} value={f.family}>
                {f.family}
              </option>
            ))}
          </select>
          <div className="rounded border border-[var(--scorp-border)] bg-black/30 px-4 py-3">
            <p className="text-[10px] uppercase tracking-wider text-[var(--scorp-muted)]">Aperçu client</p>
            <div
              className="mt-2 min-h-[2.5rem] text-2xl text-white"
              dangerouslySetInnerHTML={{
                __html: renderTypographicSignature(previewName, sigFont, {
                  contractId: engagementId,
                  role: "employee",
                }),
              }}
            />
          </div>
          {cabinetOfficialSignature?.text ? (
            <div className="rounded border border-[var(--scorp-gold)]/25 bg-black/20 px-4 py-3">
              <p className="text-[10px] uppercase tracking-wider text-[var(--scorp-muted)]">
                Aperçu cabinet (compte)
              </p>
              <div
                className="mt-2 min-h-[2.5rem] text-2xl text-white"
                dangerouslySetInnerHTML={{
                  __html: renderTypographicSignature(
                    cabinetOfficialSignature.text,
                    cssFontFamily(cabinetOfficialSignature.font),
                    { contractId: engagementId, role: "employer" },
                  ),
                }}
              />
              {cabinetOfficialSignature.title ? (
                <p className="mt-1 text-xs text-[var(--scorp-muted)]">{cabinetOfficialSignature.title}</p>
              ) : null}
              <p className="mt-2 text-xs text-[var(--scorp-muted)]">
                Police : {cabinetOfficialSignature.font}. Modifier dans{" "}
                <Link href="/portal/compte" className="text-[var(--scorp-gold)] underline">
                  Compte, Signature officielle
                </Link>
                , puis rafraîchir cette page.
              </p>
            </div>
          ) : (
            <p className="text-xs text-[var(--scorp-muted)]">
              Cabinet : configurez la griffe dans{" "}
              <Link href="/portal/compte" className="text-[var(--scorp-gold)] underline">
                Compte, Signature officielle
              </Link>
              .
            </p>
          )}
        </div>
      );
    }
    if (def.type === "usd" || def.type === "number" || def.type === "percent") {
      return (
        <label key={key} className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
          {def.hint ? <FieldHint text={def.hint} /> : null}
          <input
            type="number"
            min={0}
            value={Number(params[key] ?? 0)}
            onChange={(e) => setField(key, Number(e.target.value))}
          />
        </label>
      );
    }
    if (def.type === "usd_optional") {
      if (!useTotalOverride) return null;
      return (
        <label key={key} className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
          <FieldHint text={def.hint} />
          <input
            type="number"
            min={0}
            value={Number(params.packageTotalOverride ?? computedTotal)}
            onChange={(e) => setField("packageTotalOverride", Number(e.target.value))}
          />
        </label>
      );
    }
    if (def.type === "line_items") {
      const items = (params.lineItems as LineItem[]) ?? [];
      return (
        <div key={key} className="space-y-3 sm:col-span-2">
          <div>
            <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
            <FieldHint text={def.hint} />
          </div>
          {items.map((row, i) => (
            <div key={row.id || i} className="grid gap-2 rounded border border-[var(--scorp-border)] p-3 sm:grid-cols-3">
              <input
                value={row.label}
                placeholder="Libellé (ex. Forfait mandat)"
                aria-label="Libellé du poste"
                onChange={(e) => {
                  const next = [...items];
                  next[i] = { ...row, label: e.target.value };
                  setField("lineItems", next);
                }}
              />
              <input
                type="number"
                min={0}
                placeholder="Montant USD"
                aria-label="Montant USD"
                value={row.amountUsd}
                onChange={(e) => {
                  const next = [...items];
                  next[i] = { ...row, amountUsd: Number(e.target.value) };
                  setField("lineItems", next);
                }}
              />
              <button
                type="button"
                className="text-xs text-[var(--scorp-muted)] text-left"
                onClick={() => setField("lineItems", items.filter((_, j) => j !== i))}
              >
                Retirer ce poste
              </button>
            </div>
          ))}
          <button
            type="button"
            className="text-xs text-[var(--scorp-gold)] underline"
            onClick={() =>
              setField("lineItems", [
                ...items,
                { id: `line_${items.length + 1}`, label: "", amountUsd: 0 },
              ])
            }
          >
            Ajouter une ligne honoraire
          </button>
        </div>
      );
    }
    if (def.type === "billing_cadence") {
      const cadence = String(params.billingCadence ?? "ONE_TIME");
      return (
        <label key={key} className="flex flex-col gap-1 text-sm sm:col-span-2">
          <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
          <FieldHint text={def.hint} />
          <select
            value={cadence}
            onChange={(e) => setField("billingCadence", e.target.value as BillingCadence)}
            className="rounded border border-[var(--scorp-border)] bg-transparent px-3 py-2 text-white"
          >
            <option value="ONE_TIME">Paiement unique</option>
            <option value="WEEKLY">Hebdomadaire</option>
            <option value="MONTHLY">Mensuel</option>
            <option value="MILESTONE">Jalons</option>
            <option value="CUSTOM">Sur mesure</option>
          </select>
        </label>
      );
    }
    if (def.type === "payment_schedule") {
      const schedule = (params.paymentSchedule as PaymentScheduleInstallment[]) ?? [];
      function applyPreset(
        preset: "single" | "half" | "threesplit" | "weekly" | "monthly",
      ) {
        if (preset === "single") {
          setField("paymentSchedule", [
            {
              id: "p1",
              label: "Solde unique",
              kind: "percent",
              value: 100,
              dueRule: "on_sign",
            },
          ]);
          setField("billingCadence", "ONE_TIME");
          return;
        }
        if (preset === "half") {
          setField("paymentSchedule", [
            {
              id: "p1",
              label: "Acompte",
              kind: "percent",
              value: 50,
              dueRule: "on_sign",
            },
            {
              id: "p2",
              label: "Solde",
              kind: "percent",
              value: 50,
              dueRule: "days_after_sign",
              dueOffset: 30,
            },
          ]);
          setField("billingCadence", "MILESTONE");
          return;
        }
        if (preset === "threesplit") {
          setField("paymentSchedule", [
            { id: "p1", label: "Tranche 1", kind: "percent", value: 40, dueRule: "on_sign" },
            {
              id: "p2",
              label: "Tranche 2",
              kind: "percent",
              value: 30,
              dueRule: "days_after_sign",
              dueOffset: 30,
            },
            {
              id: "p3",
              label: "Tranche 3",
              kind: "percent",
              value: 30,
              dueRule: "days_after_sign",
              dueOffset: 60,
            },
          ]);
          setField("billingCadence", "MILESTONE");
          return;
        }
        if (preset === "weekly") {
          setField("paymentSchedule", [
            {
              id: "w1",
              label: "Facturation hebdomadaire",
              kind: "percent",
              value: 100,
              dueRule: "weekly",
              dueWeekday: 1,
            },
          ]);
          setField("billingCadence", "WEEKLY");
          return;
        }
        setField("paymentSchedule", [
          {
            id: "m1",
            label: "Mensualité",
            kind: "percent",
            value: 100,
            dueRule: "monthly",
            dueMonthDay: 1,
          },
        ]);
        setField("billingCadence", "MONTHLY");
      }
      return (
        <div key={key} className="space-y-3 sm:col-span-2">
          <div>
            <span className="text-xs font-medium text-white">{label}</span>
            <FieldHint text={def.hint} />
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["single", "Paiement unique"],
                ["half", "50 / 50"],
                ["threesplit", "40 / 30 / 30"],
                ["weekly", "Hebdo"],
                ["monthly", "Mensualités"],
              ] as const
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                className="rounded border border-[var(--scorp-border)] px-2 py-1 text-xs text-white"
                onClick={() => applyPreset(id)}
              >
                {lbl}
              </button>
            ))}
          </div>
          {paymentPercentWarn ? (
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs text-amber-200">{paymentPercentWarn}</p>
              <button
                type="button"
                className="text-xs text-[var(--scorp-gold)] underline"
                onClick={() =>
                  setField(
                    "paymentSchedule",
                    balancePaymentSchedulePercents(schedule),
                  )
                }
              >
                Ajuster à 100 %
              </button>
            </div>
          ) : null}
          {schedule.map((row, i) => (
            <div key={row.id || i} className="grid gap-2 rounded border border-[var(--scorp-border)] p-3">
              <input
                value={row.label}
                placeholder="Libellé tranche"
                onChange={(e) => {
                  const next = [...schedule];
                  next[i] = { ...row, label: e.target.value };
                  setField("paymentSchedule", next);
                }}
              />
              <select
                value={row.kind}
                onChange={(e) => {
                  const next = [...schedule];
                  next[i] = { ...row, kind: e.target.value as "percent" | "fixed" };
                  setField("paymentSchedule", next);
                }}
                className="rounded border border-[var(--scorp-border)] bg-transparent px-2 py-1 text-sm text-white"
              >
                <option value="percent">Pourcentage</option>
                <option value="fixed">Montant fixe USD</option>
              </select>
              <input
                type="number"
                min={0}
                value={row.value}
                onChange={(e) => {
                  const next = [...schedule];
                  next[i] = { ...row, value: Number(e.target.value) };
                  setField("paymentSchedule", next);
                }}
              />
              <select
                value={row.dueRule}
                onChange={(e) => {
                  const next = [...schedule];
                  next[i] = {
                    ...row,
                    dueRule: e.target.value as PaymentScheduleInstallment["dueRule"],
                  };
                  setField("paymentSchedule", next);
                }}
                className="rounded border border-[var(--scorp-border)] bg-transparent px-2 py-1 text-sm text-white"
              >
                <option value="on_sign">À la signature</option>
                <option value="days_after_sign">Jours après signature</option>
                <option value="weekly">Hebdomadaire</option>
                <option value="monthly">Mensuel</option>
                <option value="custom">Libellé libre</option>
              </select>
              {row.dueRule === "days_after_sign" ? (
                <input
                  type="number"
                  min={0}
                  placeholder="J+"
                  value={row.dueOffset ?? 0}
                  onChange={(e) => {
                    const next = [...schedule];
                    next[i] = { ...row, dueOffset: Number(e.target.value) };
                    setField("paymentSchedule", next);
                  }}
                />
              ) : null}
              {row.dueRule === "custom" ? (
                <input
                  value={row.dueLabel ?? ""}
                  placeholder="Échéance libre"
                  onChange={(e) => {
                    const next = [...schedule];
                    next[i] = { ...row, dueLabel: e.target.value };
                    setField("paymentSchedule", next);
                  }}
                />
              ) : null}
              <button
                type="button"
                className="text-xs text-[var(--scorp-muted)] text-left"
                onClick={() => setField("paymentSchedule", schedule.filter((_, j) => j !== i))}
              >
                Retirer la tranche
              </button>
            </div>
          ))}
          <button
            type="button"
            className="text-xs text-[var(--scorp-gold)] underline"
            onClick={() =>
              setField("paymentSchedule", [
                ...schedule,
                {
                  id: crypto.randomUUID(),
                  label: "",
                  kind: "percent",
                  value: 0,
                  dueRule: "on_sign",
                },
              ])
            }
          >
            Ajouter une tranche
          </button>
        </div>
      );
    }
    if (def.type === "in_kind_benefits") {
      const benefits = (params.inKindBenefits as InKindBenefit[]) ?? [];
      const sectorId = organization?.defaultSectorId;
      const categories: InKindBenefitCategory[] = [
        "hospitality_catering",
        "fleet_maintenance",
        "media_influence",
        "real_estate_access",
        "security_logistics",
        "tech_comms",
        "medical_discretion",
        "vip_nightlife_intel",
        "corporate_supplies",
        "custom_barter",
      ];
      return (
        <div key={key} className="space-y-3 sm:col-span-2">
          <div>
            <span className="text-xs font-medium text-white">{label}</span>
            <FieldHint text={def.hint} />
          </div>
          <p className="text-xs text-[var(--scorp-muted)]">
            Brut {formatUsd(computedGross)}
            {computedNet < computedGross
              ? ` · Net financier ${formatUsd(computedNet)}`
              : ""}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded border border-[var(--scorp-border)] px-2 py-1 text-xs text-white"
              onClick={() => setField("inKindBenefits", inKindPresetsForSector(sectorId))}
            >
              Suggérer selon le secteur de l&apos;entreprise
            </button>
          </div>
          {benefits.map((row, i) => (
            <div key={row.id} className="grid gap-2 rounded border border-[var(--scorp-border)] p-3">
              <select
                value={row.category}
                onChange={(e) => {
                  const next = [...benefits];
                  next[i] = { ...row, category: e.target.value as InKindBenefitCategory };
                  setField("inKindBenefits", next);
                }}
                className="rounded border border-[var(--scorp-border)] bg-transparent px-2 py-1 text-sm text-white"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {inKindCategoryLabelFr(c)}
                  </option>
                ))}
              </select>
              <input
                value={row.title}
                placeholder="Intitulé"
                onChange={(e) => {
                  const next = [...benefits];
                  next[i] = { ...row, title: e.target.value };
                  setField("inKindBenefits", next);
                }}
              />
              <input
                value={row.quotaLabel}
                placeholder="Quota / fréquence"
                onChange={(e) => {
                  const next = [...benefits];
                  next[i] = { ...row, quotaLabel: e.target.value };
                  setField("inKindBenefits", next);
                }}
              />
              <input
                type="number"
                min={0}
                placeholder="Valorisation USD"
                value={row.estimatedValueUsd}
                onChange={(e) => {
                  const next = [...benefits];
                  next[i] = { ...row, estimatedValueUsd: Number(e.target.value) };
                  setField("inKindBenefits", next);
                }}
              />
              <input
                type="number"
                min={0}
                placeholder="Pénalité substitution USD"
                value={row.fallbackPenaltyUsd}
                onChange={(e) => {
                  const next = [...benefits];
                  next[i] = { ...row, fallbackPenaltyUsd: Number(e.target.value) };
                  setField("inKindBenefits", next);
                }}
              />
              <p className="text-[11px] text-[var(--scorp-muted)]">
                Montant dû en substitution si la prestation en nature n&apos;est pas exécutée. Laisser 0 pour omettre au contrat.
              </p>
              <input
                value={row.beneficiariesScope}
                placeholder="Bénéficiaires accrédités"
                onChange={(e) => {
                  const next = [...benefits];
                  next[i] = { ...row, beneficiariesScope: e.target.value };
                  setField("inKindBenefits", next);
                }}
              />
              <label className="flex items-center gap-2 text-xs text-white">
                <input
                  type="checkbox"
                  checked={row.deductFromTotal}
                  onChange={(e) => {
                    const next = [...benefits];
                    next[i] = { ...row, deductFromTotal: e.target.checked };
                    setField("inKindBenefits", next);
                  }}
                />
                Déduire du solde financier
              </label>
              <button
                type="button"
                className="text-xs text-[var(--scorp-muted)] text-left"
                onClick={() => setField("inKindBenefits", benefits.filter((_, j) => j !== i))}
              >
                Retirer la contrepartie
              </button>
            </div>
          ))}
          <button
            type="button"
            className="text-xs text-[var(--scorp-gold)] underline"
            onClick={() =>
              setField("inKindBenefits", [
                ...benefits,
                {
                  id: crypto.randomUUID(),
                  category: "custom_barter",
                  title: "",
                  quotaLabel: "",
                  estimatedValueUsd: 0,
                  deductFromTotal: false,
                  fallbackPenaltyUsd: 0,
                  beneficiariesScope: "Équipe mandat S·CORP désignée",
                },
              ])
            }
          >
            Ajouter une contrepartie
          </button>
        </div>
      );
    }
    if (def.type === "modules") {
      const mods = (params.modules as Record<string, boolean>) ?? {};
      if (moduleKeys.length === 0) return null;
      return (
        <div key={key} className="space-y-3 sm:col-span-2">
          <div>
            <span className="text-xs font-medium text-white">{label}</span>
            <FieldHint text={def.hint} />
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {moduleKeys.map((mk) => (
              <li key={mk}>
                <label className="flex cursor-pointer gap-3 rounded border border-[var(--scorp-border)] p-3 has-[:checked]:border-[var(--scorp-gold)]">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={Boolean(mods[mk])}
                    onChange={(e) => setField("modules", { ...mods, [mk]: e.target.checked })}
                  />
                  <span className="min-w-0">
                    <span className="block text-sm text-white">{moduleLabel(mk)}</span>
                    {moduleDefs[mk]?.hint ? (
                      <span className="mt-1 block text-xs text-[var(--scorp-muted)]">
                        {moduleDefs[mk].hint}
                      </span>
                    ) : null}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      );
    }
    return (
      <label key={key} className="flex flex-col gap-1 text-sm">
        <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
        {def.hint ? <FieldHint text={def.hint} /> : null}
        <input value={String(params[key] ?? "")} onChange={(e) => setField(key, e.target.value)} />
      </label>
    );
  }

  const formColumn = (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="text-xs text-[var(--scorp-muted)]">
          Chaque révision JPEG est archivée (historique en bas de page).
        </p>
        {templateMeta.formHint ? (
          <p className="rounded border border-[var(--scorp-border)] bg-white/5 p-3 text-xs leading-relaxed text-[var(--scorp-muted)]">
            {templateMeta.formHint}
          </p>
        ) : null}
      </div>

      {isOrphan ? (
        <section className="rounded border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
          <p className="text-sm text-amber-100">Ce brouillon n&apos;est rattaché à aucune structure.</p>
          <EngagementAttachOrg engagementId={engagementId} />
        </section>
      ) : organization ? (
        <section className="rounded border border-[var(--scorp-border)] bg-white/5 p-4">
          <p className="text-xs uppercase tracking-wide text-[var(--scorp-muted)]">Entreprise liée</p>
          <p className="mt-1 text-sm text-white">{organization.displayName}</p>
          <p className="text-xs text-[var(--scorp-muted)]">
            {organization.legalName} · signataire {organization.representativeName}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <Link
              href={`/portal/tools/contracts/org/${encodeURIComponent(organization.id)}?tab=mandats`}
              className="text-[var(--scorp-gold)] underline"
            >
              Dossier · Mandats cabinet
            </Link>
            {showStaffOrgLink ? (
              <Link href={`/portal/entreprise/${organization.id}`} className="text-[var(--scorp-gold)] underline">
                Fiche employeur
              </Link>
            ) : null}
          </div>
        </section>
      ) : null}

      <EngagementMatterPicker
        matterId={matterId}
        matterLabel={matterLabel}
        disabled={busy !== null}
        onLink={(m) => {
          setMatterId(m.id);
          setMatterLabel(`${m.number} · ${m.title}`);
        }}
        onUnlink={() => {
          setMatterId(null);
        }}
      />

      {catalogPacks.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-sm font-medium text-white">Appliquer un pack</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {catalogPacks.map((p) => (
              <button
                key={p.id}
                type="button"
                className="rounded border border-[var(--scorp-border)] p-3 text-left hover:border-[var(--scorp-gold)]"
                disabled={busy !== null}
                onClick={() => void applyPack(p.id, "merge")}
              >
                <span className="text-sm text-white">{p.title}</span>
                {p.description ? (
                  <span className="mt-1 block text-xs text-[var(--scorp-muted)]">{p.description}</span>
                ) : null}
              </button>
            ))}
          </div>
          {packConfirm ? (
            <div className="rounded border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100">
              <p>Des honoraires ou contreparties existent. Fusionner ou remplacer ?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="text-xs underline"
                  onClick={() => void applyPack(packConfirm.packId, "merge", true)}
                >
                  Fusionner
                </button>
                <button
                  type="button"
                  className="text-xs underline"
                  onClick={() => void applyPack(packConfirm.packId, "replace_financials", true)}
                >
                  Remplacer les montants
                </button>
                <button type="button" className="text-xs text-[var(--scorp-muted)]" onClick={() => setPackConfirm(null)}>
                  Annuler
                </button>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {error ? <p className="text-xs text-red-400">{error}</p> : null}
      {saveStatus === "saving" ? (
        <p className="text-xs text-[var(--scorp-muted)]">Sauvegarde…</p>
      ) : saveStatus === "saved" ? (
        <p className="text-xs text-[var(--scorp-muted)]">Enregistré</p>
      ) : null}

      {templateMeta.fieldGroups.map((group) => (
        <section key={group.label} className="space-y-3">
          <h2 className="text-sm font-medium text-white">{group.label}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {group.fields.includes("packageTotalOverride") ? (
              <>
                <p className="text-sm text-[var(--scorp-gold)] sm:col-span-2">
                  Total brut : {formatUsd(computedGross)}
                  {computedNet < computedGross
                    ? ` · Net financier : ${formatUsd(computedNet)}`
                    : ""}
                </p>
                <label className="flex flex-col gap-1 text-sm sm:col-span-2">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={useTotalOverride}
                      onChange={(e) =>
                        setField(
                          "packageTotalOverride",
                          e.target.checked ? computedTotal : null,
                        )
                      }
                    />
                    <span>Forcer le total affiché au contrat</span>
                  </span>
                  <FieldHint text={fieldDefs.packageTotalOverride?.hint} />
                </label>
              </>
            ) : null}
            {group.fields.map((f) => renderField(f))}
          </div>
        </section>
      ))}

      {isFinal ? (
        <p className="rounded border border-emerald-400/35 bg-emerald-950/20 px-3 py-2 text-sm text-emerald-50">
          Mandat validé (FINAL). Les paramètres ne sont plus modifiables.
        </p>
      ) : null}

      {showEngagementIbanWarning ? (
        <p className="rounded border border-amber-500/35 bg-amber-950/50 p-fib-2 text-xs text-amber-100/95">
          {facadePortalContracts.engagementCabinetIbanMissingWarning}
        </p>
      ) : null}

      <div className="space-fib-3">
        <div className="flex flex-wrap items-center gap-fib-3">
          <button
            type="button"
            className="scorp-btn-primary px-4 py-2 text-sm"
            disabled={busy !== null || isOrphan || isFinal || Boolean(paymentPercentWarn)}
            onClick={() => void generateJpeg(false)}
          >
            {busy === "jpeg" ? "JPEG…" : "Générer la révision officielle (JPEG)"}
          </button>
          {!isFinal ? (
            <button
              type="button"
              className="scorp-btn-secondary px-4 py-2 text-sm"
              disabled={busy !== null || isOrphan || revisions.length < 1}
              onClick={() => void finalizeMandat()}
            >
              {busy === "finalize" ? "Validation…" : "Valider le mandat"}
            </button>
          ) : null}
          <button
            type="button"
            className="scorp-btn-secondary px-4 py-2 text-sm"
            disabled={busy !== null || isFinal}
            onClick={() => void save()}
          >
            {busy === "save" ? "…" : "Sauvegarder le brouillon"}
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button
            type="button"
            className="scorp-link text-xs"
            disabled={busy !== null || isOrphan || isFinal}
            onClick={() => void generateJpeg(true)}
          >
            Télécharger en JPEG
          </button>
          <button
            type="button"
            className="scorp-link text-xs"
            disabled={busy !== null || isOrphan || isFinal}
            onClick={() => void createPatronPreviewLink()}
          >
            Lien lecture patron
          </button>
        </div>
      </div>

      {copyHint ? <p className="text-xs text-[var(--scorp-muted)]">{copyHint}</p> : null}
      {patronPreviewUrl ? (
        <p className="text-xs text-[var(--scorp-muted)] break-all">
          Lien patron :{" "}
          <a className="text-[var(--scorp-gold)] underline" href={patronPreviewUrl} target="_blank" rel="noreferrer">
            {patronPreviewUrl}
          </a>
        </p>
      ) : null}

      {revisions.length > 0 || isFinal ? (
        <section className="space-y-3 rounded border border-[var(--scorp-gold)]/35 p-3">
          <h3 className="text-xs font-medium uppercase tracking-wide text-[var(--scorp-muted)]">
            Livrable / imprimante
          </h3>
          <DeliverableJpegPanel
            printerUrl={printerUrl}
            publicJpegUrl={publicMandatJpegUrl}
            hint={
              printerUrl || publicMandatJpegUrl
                ? "Collez l'URL complète qui commence par https:// dans l'imprimante. Ne pas utiliser /api/portal/ ni un chemin du type engagements/…"
                : "Générez le JPEG du mandat pour créer le lien imprimante (hosted public)."
            }
            onCopied={(which) =>
              setCopyHint(which === "printer" ? "Lien imprimante copié." : "Lien JPEG copié.")
            }
          />
          {!isFinal ? (
            <p className="text-xs text-[var(--scorp-muted)]">
              Brouillon : le lien hosted permet l&apos;impression en jeu. La page /m/ et le JPEG mandat.jpg public
              arrivent après validation FINAL.
            </p>
          ) : null}
          {sharePageUrl ? (
            <div className="space-y-2 border-t border-[var(--scorp-border)] pt-2 text-xs">
              <p className="text-[var(--scorp-muted)]">Page partage (lecture web) :</p>
              <JpegLinkRow
                href={sharePageUrl}
                raw={sharePageUrl}
                onCopied={() => setCopyHint("Lien partage copié.")}
              />
            </div>
          ) : null}
        </section>
      ) : null}

      {transmissionRecap ? (
        <section className="space-y-2">
          <h3 className="text-xs font-medium uppercase tracking-wide text-[var(--scorp-muted)]">
            Transmission sécurisée
          </h3>
          <textarea
            readOnly
            rows={3}
            className="w-full rounded border border-[var(--scorp-border)] bg-black/30 p-3 text-xs text-white"
            value={transmissionRecap}
          />
          <button
            type="button"
            className="text-xs text-[var(--scorp-gold)] underline"
            onClick={() => void navigator.clipboard.writeText(transmissionRecap)}
          >
            Copier le message Discord
          </button>
        </section>
      ) : null}

      <div className="flex flex-wrap items-center gap-4 border-t border-[var(--scorp-border)] pt-4">
        <ClausePlaybookDrawer
          onInsert={(text) =>
            setParams((p) => ({
              ...p,
              missionObject: `${String(p.missionObject ?? "")}\n\n${text}`.trim(),
            }))
          }
        />
        {revisions.length >= 2 ? <RevisionCompareDrawer engagementId={engagementId} /> : null}
      </div>

      {revisions.length > 0 ? (
        <section className="space-y-2 border-t border-[var(--scorp-border)] pt-4">
          <h3 className="text-xs font-medium uppercase tracking-wide text-[var(--scorp-muted)]">
            Historique des révisions (JPEG)
          </h3>
          <ul className="space-y-1 text-xs text-[var(--scorp-muted)]">
            {revisions.map((r) => (
              <li key={r.version} className="flex flex-wrap items-center gap-3">
                <span>Version {r.version}</span>
                <span>{new Date(r.generatedAt).toLocaleString("fr-FR")}</span>
                <a
                  className="text-[var(--scorp-gold)] underline"
                  href={`/api/portal/engagements/${engagementId}/revisions/${r.version}/jpeg`}
                >
                  Télécharger JPEG
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {canDelete && deleteConfirmLabel && deleteRedirectHref ? (
        <EngagementDeletePanel
          engagementId={engagementId}
          confirmLabel={deleteConfirmLabel}
          redirectHref={deleteRedirectHref}
        />
      ) : null}
    </div>
  );

  return (
    <div className="portal-card relative p-fib-3">
      <PortalExportOverlay
        open={busy === "jpeg" || busy === "finalize"}
        label={busy === "finalize" ? "Validation du mandat" : "Génération JPEG du mandat"}
        fullViewport
      />
      <PortalSplitPreviewShell
        pane={splitPane}
        onPaneChange={setSplitPane}
        previewLabel="Aperçu mandat"
        gridClassName="fib-split lg:items-start"
        form={formColumn}
        preview={
          <aside className="mt-6 lg:mt-0">
            <div className="portal-doc-preview-pane">
              <p className="portal-doc-preview-pane__label border-b border-[var(--scorp-border)] px-2 py-1.5 font-mono text-[10px] uppercase tracking-wide text-[var(--scorp-muted)]">
                Aperçu officiel du mandat
              </p>
              <div className="portal-doc-preview-pane__body">
                <div className="portal-doc-preview-stage mx-auto w-full max-w-[min(220mm,100%)] p-1.5">
                  {previewHtml ? (
                    <AutoHeightIframe
                      title="Aperçu mandat"
                      className="rounded bg-white shadow-sm"
                      srcDoc={previewHtml}
                      sandbox=""
                      minHeightPx={ENGAGEMENT_PREVIEW_MIN_HEIGHT_PX}
                    />
                  ) : (
                    <p className="p-4 text-xs text-[var(--scorp-muted)]">Chargement de l&apos;aperçu…</p>
                  )}
                </div>
              </div>
            </div>
          </aside>
        }
      />
    </div>
  );
}