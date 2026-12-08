"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ContractPayload } from "@/lib/contracts/types";
import { isDeliverablesFreshAtEpoch } from "@/lib/contracts/deliverables-fresh";
import {
  deliverableUrlWithCacheBust,
  deliverablesVersionToken,
  formatRegenDeliverablesMessage,
  type RegenDeliverablesApiBody,
} from "@/lib/contracts/regen-deliverables-ui";
import type { CompensationModel } from "@/lib/contracts/compensation-policies";
import { gradeRequiresManagerFinalization } from "@/lib/contracts/cabinet-executive-grade";
import { facadePortalContracts } from "@/content/facade";
import { ContractClauseOptions } from "@/components/portal/contracts/ContractClauseOptions";
import { ParticipationClauseParams } from "@/components/portal/contracts/ParticipationClauseParams";
import { ContractEmployeeInvite } from "@/components/portal/contracts/ContractEmployeeInvite";
import { ContractDeletePanel } from "@/components/portal/contracts/ContractDeletePanel";
import { ContractEmployerBanner } from "@/components/portal/contracts/ContractEmployerBanner";

type GradeOption = {
  gradeId: string;
  labelFr: string;
  weeklyAmount: number;
  defaultJobTitle?: string;
};

type Props = {
  contractId: string;
  initialPayload: ContractPayload;
  sectorId: string;
  sectorLabelFr: string;
  grade: string;
  status: "DRAFT" | "FINAL";
  employerKind: "PRESET" | "ORGANIZATION";
  grades: GradeOption[];
  clauses: { id: string; label: string; required?: boolean; when?: string }[];
  clauseCatalog: {
    fieldDefs: Record<string, { type: string; label: string; hint?: string; min?: number; max?: number }>;
    clauses: Record<
      string,
      { fields: string[]; defaults: Record<string, unknown>; requiredFields: string[] }
    >;
  };
  canDelete: boolean;
  deleteConfirmLabel: string;
  participationClauses: { id: string; label: string }[];
  baseRatioOfMax: number;
  canFinalizeExecutive: boolean;
  isManagerPlus: boolean;
  canReopen: boolean;
  publicSheetUrl: string;
  publicFicheUrl: string;
  publicFullUrl: string;
  publicShareUrl: string;
  publicPdfUrl: string;
  publicPageUrls: string[];
  publicFullPageUrls: string[];
  sheetUpdatedAt: string | null;
  pdfUpdatedAt: string | null;
  deliverablesEpoch: string | null;
  deliverablesStale: boolean;
  sheetPageCount: number;
  fichePageCount: number;
  sheetRasterStatus: "READY" | "PARTIAL" | "FAILED" | null;
  employeeInviteUrl: string | null;
  employeeInviteExpiresAt: string | null;
  employeeInviteSubmittedAt: string | null;
  employerOrg?: {
    id: string;
    displayName: string;
    legalName: string;
    legalForm: string;
    representativeName: string;
  } | null;
};

function validationErrorLabel(err: { field: string; message: string }): string {
  const remuneration =
    err.field === "clauses" ||
    err.field.startsWith("pay.participation") ||
    err.field.startsWith("clauseParams.participation_");
  if (remuneration) return `${err.message} (voir section Rémunération)`;
  return err.message;
}

const PAY_MODELS: { value: CompensationModel; label: string }[] = [
  { value: "FIXED", label: "Forfait conventionné (≤ plafond)" },
  { value: "BASE_PLUS_PARTICIPATION", label: "Base + intéressement" },
  { value: "PARTICIPATION_ONLY_CAPPED", label: "Intéressement seul (plafond)" },
];

function DeliverableCard({
  title,
  subtitle,
  emphasized,
  jpegUrl,
  jpegRaw,
  onCopied,
}: {
  title: string;
  subtitle: string;
  emphasized?: boolean;
  jpegUrl: string;
  jpegRaw: string;
  onCopied: () => void;
}) {
  return (
    <div
      className={`rounded border p-3 space-y-2 text-xs ${
        emphasized ? "border-[var(--scorp-gold)]/45 bg-white/[0.03]" : "border-white/10"
      }`}
    >
      <p className="text-sm font-medium text-white">{title}</p>
      <p className="text-[var(--scorp-muted)]">{subtitle}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded border border-[var(--scorp-gold)]/40 px-2 py-1 text-white hover:bg-white/5"
          onClick={() => void navigator.clipboard.writeText(jpegRaw).then(onCopied)}
        >
          Copier lien JPEG
        </button>
        <a className="scorp-link self-center" href={jpegUrl} target="_blank" rel="noreferrer">
          Ouvrir JPEG
        </a>
      </div>
    </div>
  );
}

export function ContractEditor({
  contractId,
  initialPayload,
  sectorId: initialSectorId,
  sectorLabelFr,
  grade: initialGrade,
  status: initialStatus,
  employerKind,
  grades,
  clauses,
  clauseCatalog,
  canDelete,
  deleteConfirmLabel,
  participationClauses,
  baseRatioOfMax,
  canFinalizeExecutive,
  isManagerPlus,
  canReopen,
  publicSheetUrl,
  publicFicheUrl,
  publicFullUrl,
  publicShareUrl,
  publicPdfUrl,
  publicPageUrls: initialPublicPageUrls,
  publicFullPageUrls: initialPublicFullPageUrls,
  sheetUpdatedAt: initialSheetUpdatedAt,
  pdfUpdatedAt: initialPdfUpdatedAt,
  deliverablesEpoch,
  deliverablesStale: initialDeliverablesStale,
  sheetPageCount: initialSheetPageCount,
  fichePageCount: initialFichePageCount,
  sheetRasterStatus: initialRasterStatus,
  employeeInviteUrl,
  employeeInviteExpiresAt,
  employeeInviteSubmittedAt,
  employerOrg,
}: Props) {
  const router = useRouter();
  const [status, setStatus] = useState<"DRAFT" | "FINAL">(initialStatus);
  const [sheetUpdatedAt, setSheetUpdatedAt] = useState<string | null>(initialSheetUpdatedAt);
  const [pdfUpdatedAt, setPdfUpdatedAt] = useState<string | null>(initialPdfUpdatedAt);
  const [deliverablesStale, setDeliverablesStale] = useState(initialDeliverablesStale);
  const [sheetPageCount, setSheetPageCount] = useState(initialSheetPageCount);
  const [fichePageCount, setFichePageCount] = useState(initialFichePageCount);
  const [sheetRasterStatus, setSheetRasterStatus] = useState(initialRasterStatus);
  const [publicPageUrls, setPublicPageUrls] = useState(initialPublicPageUrls);
  const [publicFullPageUrls, setPublicFullPageUrls] = useState(initialPublicFullPageUrls);
  const [previewPreset, setPreviewPreset] = useState<"employee-fiche" | "certified-full">("employee-fiche");
  const [previewTick, setPreviewTick] = useState(0);
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewLoading, setPreviewLoading] = useState(true);
  const [previewSource, setPreviewSource] = useState<"html" | "deliverable">("html");
  const previewAbortRef = useRef<AbortController | null>(null);
  const [regenBusy, setRegenBusy] = useState(false);
  const [finalizeBusy, setFinalizeBusy] = useState(false);
  const [payload, setPayload] = useState(initialPayload);
  const initialPayloadKey = useMemo(() => JSON.stringify(initialPayload), [initialPayload]);
  const [sectorId, setSectorId] = useState(initialSectorId);
  const [grade, setGrade] = useState(initialGrade);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [regenFeedbackTone, setRegenFeedbackTone] = useState<"error" | "success" | "partial" | null>(null);
  const [errors, setErrors] = useState<{ field: string; message: string }[]>([]);

  useEffect(() => {
    setPayload(initialPayload);
  }, [initialPayloadKey, initialPayload]);

  const deliverablesCacheVersion = useMemo(
    () => deliverablesVersionToken(sheetUpdatedAt, pdfUpdatedAt),
    [sheetUpdatedAt, pdfUpdatedAt],
  );
  const deliverablePreviewUrl = useMemo(() => {
    const base = previewPreset === "employee-fiche" ? publicFicheUrl : publicFullUrl;
    return deliverableUrlWithCacheBust(base, deliverablesCacheVersion);
  }, [deliverablesCacheVersion, previewPreset, publicFicheUrl, publicFullUrl]);
  const publicFicheUrlCached = useMemo(
    () => deliverableUrlWithCacheBust(publicFicheUrl, deliverablesCacheVersion),
    [publicFicheUrl, deliverablesCacheVersion],
  );
  const publicFullUrlCached = useMemo(
    () => deliverableUrlWithCacheBust(publicFullUrl, deliverablesCacheVersion),
    [publicFullUrl, deliverablesCacheVersion],
  );

  const executiveGrade = gradeRequiresManagerFinalization(sectorId, grade);
  const cabinetPreset = employerKind === "PRESET";

  const selectedGrade = useMemo(() => grades.find((g) => g.gradeId === grade), [grades, grade]);
  const compensationModel: CompensationModel =
    cabinetPreset ? "FIXED" : (payload.pay.compensationModel ?? "FIXED");
  const weeklyMax = payload.pay.weeklyMaxAmount ?? payload.pay.weeklyAmount ?? 0;

  function syncParticipationClauses(next: ContractPayload, clauseId?: string): ContractPayload {
    const set = new Set(next.clauses.filter((c) => !c.startsWith("participation_")));
    if (clauseId) set.add(clauseId);
    return { ...next, clauses: [...set] };
  }

  function onCompensationModelChange(model: CompensationModel) {
    const max = weeklyMax || selectedGrade?.weeklyAmount || payload.pay.weeklyAmount;
    const pay = { ...payload.pay, compensationModel: model, weeklyMaxAmount: max, weeklyAmount: max };
    if (model === "FIXED") {
      pay.weeklyBaseAmount = undefined;
      pay.participationClauseId = undefined;
      setPayload(syncParticipationClauses({ ...payload, pay }, undefined));
      return;
    }
    const clauseId =
      participationClauses.find((c) => c.id === payload.pay.participationClauseId)?.id ??
      participationClauses[0]?.id;
    pay.participationClauseId = clauseId;
    if (model === "BASE_PLUS_PARTICIPATION") {
      pay.weeklyBaseAmount = Math.round(max * baseRatioOfMax);
    } else {
      pay.weeklyBaseAmount = undefined;
    }
    setPayload(syncParticipationClauses({ ...payload, pay }, clauseId));
  }

  const patchPayload = useCallback(
    async (next: ContractPayload, nextGrade: string, nextSector: string) => {
      setSaving(true);
      setMessage(null);
      const res = await fetch(`/api/portal/contracts/${contractId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payload: next, grade: nextGrade, sectorId: nextSector }),
      });
      setSaving(false);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data.details) setErrors(data.details);
        setMessage("Enregistrement refusé.");
        return false;
      }
      setErrors([]);
      setMessage("Brouillon enregistré.");
      return true;
    },
    [contractId],
  );

  function onGradeChange(nextGrade: string) {
    const row = grades.find((g) => g.gradeId === nextGrade);
    setGrade(nextGrade);
    const next = {
      ...payload,
      contract: {
        ...payload.contract,
        grade: nextGrade,
        jobTitle: row?.defaultJobTitle ?? payload.contract.jobTitle,
      },
      pay: {
        ...payload.pay,
        weeklyAmount: row?.weeklyAmount ?? payload.pay.weeklyAmount,
        weeklyMaxAmount: row?.weeklyAmount ?? payload.pay.weeklyMaxAmount ?? payload.pay.weeklyAmount,
        weeklyBaseAmount:
          compensationModel === "BASE_PLUS_PARTICIPATION" && row
            ? Math.round(row.weeklyAmount * baseRatioOfMax)
            : payload.pay.weeklyBaseAmount,
        salaryOverrideReason: undefined,
        salaryOverrideConfirmed: false,
      },
    };
    setPayload(next);
    void patchPayload(next, nextGrade, sectorId);
  }

  async function saveDraft() {
    await patchPayload(payload, grade, sectorId);
  }

  async function finalize() {
    if (executiveGrade && !canFinalizeExecutive) {
      setMessage("Ce grade exige une finalisation par la direction.");
      return;
    }
    setFinalizeBusy(true);
    setRegenFeedbackTone(null);
    setMessage("Finalisation et génération des images… 1 à 2 minutes. Ne fermez pas la page.");
    try {
      await saveDraft();
      const res = await fetch(`/api/portal/contracts/${contractId}/finalize`, { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data.details) setErrors(data.details);
        setMessage("Finalisation impossible.");
        return;
      }
      const data = await res.json().catch(() => ({}));
      setStatus("FINAL");
      if (data.sheet?.updatedAt) setSheetUpdatedAt(data.sheet.updatedAt);
      if (data.sheet?.pageCount) setSheetPageCount(data.sheet.pageCount);
      if (data.sheet?.publicPageUrls?.length) setPublicPageUrls(data.sheet.publicPageUrls);
      if (data.sheet?.sheetRasterStatus) setSheetRasterStatus(data.sheet.sheetRasterStatus);
      if (data.sheet?.fichePageCount) setFichePageCount(data.sheet.fichePageCount);
      const msgParts = ["Contrat finalisé."];
      if (data.rasterWarning) msgParts.push(data.rasterWarning);
      if (data.sheet?.skippedRaster || data.sheet?.ok === false) {
        msgParts.push("Images non générées (Chromium indisponible, voir admin).");
      } else if (data.sheet?.skippedMultiPage) msgParts.push("Une seule image (pdftoppm absent).");
      else if (data.sheet?.pageCount) msgParts.push(`Contrat complet : ${data.sheet.pageCount} page(s).`);
      setMessage(msgParts.join(" "));
      setPreviewTick((t) => t + 1);
      router.refresh();
    } finally {
      setFinalizeBusy(false);
    }
  }

  async function reopenDraft() {
    const res = await fetch(`/api/portal/contracts/${contractId}/reopen`, { method: "POST" });
    if (!res.ok) {
      setMessage("Réouverture impossible.");
      return;
    }
    setStatus("DRAFT");
    setSheetUpdatedAt(null);
    setSheetPageCount(0);
    setPublicPageUrls([]);
    setMessage("Brouillon rouvert.");
    setPreviewTick((t) => t + 1);
    router.refresh();
  }

  async function regenSheet() {
    setRegenBusy(true);
    setRegenFeedbackTone(null);
    setMessage("Génération des livrables en cours… Cela peut prendre une à deux minutes.");
    try {
      const res = await fetch(`/api/portal/contracts/${contractId}/render`, { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as RegenDeliverablesApiBody;
      const ui = formatRegenDeliverablesMessage(res.status, data);
      setRegenFeedbackTone(ui.tone);
      setMessage(ui.text);

      if (data.sheetRasterStatus) {
        setSheetRasterStatus(data.sheetRasterStatus as typeof sheetRasterStatus);
      }

      const successLike = ui.tone === "success" || ui.tone === "partial";
      if (successLike) {
        const nextSheetAt =
          typeof data.updatedAt === "string" ? data.updatedAt : data.updatedAt ? String(data.updatedAt) : null;
        const nextPdfAt =
          typeof data.pdfUpdatedAt === "string"
            ? data.pdfUpdatedAt
            : data.pdfUpdatedAt
              ? String(data.pdfUpdatedAt)
              : null;
        if (nextSheetAt) setSheetUpdatedAt(nextSheetAt);
        if (nextPdfAt) setPdfUpdatedAt(nextPdfAt);
        if (
          isDeliverablesFreshAtEpoch(
            deliverablesEpoch,
            nextPdfAt ?? pdfUpdatedAt,
            nextSheetAt ?? sheetUpdatedAt,
          )
        ) {
          setDeliverablesStale(false);
        }
        if (data.pageCount) setSheetPageCount(data.pageCount);
        if (data.fichePageCount) setFichePageCount(data.fichePageCount);
        if (data.publicPageUrls?.length) setPublicPageUrls(data.publicPageUrls);
        if (data.publicFullPageUrls?.length) setPublicFullPageUrls(data.publicFullPageUrls);
        setPreviewTick((t) => t + 1);
        router.refresh();
      }
    } catch {
      setRegenFeedbackTone("error");
      setMessage(
        "Connexion interrompue ou délai dépassé. Vérifiez l’onglet Réseau ou réessayez dans un instant.",
      );
    } finally {
      setRegenBusy(false);
    }
  }

  const loadPreviewHtml = useCallback(async () => {
    if (status === "FINAL" && previewSource === "deliverable") {
      setPreviewLoading(false);
      return;
    }
    previewAbortRef.current?.abort();
    const ac = new AbortController();
    previewAbortRef.current = ac;
    setPreviewLoading(true);
    try {
      const res =
        status === "FINAL"
          ? await fetch(
              `/api/portal/contracts/${contractId}/preview?preset=${encodeURIComponent(previewPreset)}&v=${encodeURIComponent(deliverablesCacheVersion ?? "")}`,
              { signal: ac.signal },
            )
          : await fetch(`/api/portal/contracts/${contractId}/preview`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ preset: previewPreset, payload, grade, sectorId }),
              signal: ac.signal,
            });
      if (!res.ok) return;
      const html = await res.text();
      setPreviewHtml(html);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
    } finally {
      if (!ac.signal.aborted) setPreviewLoading(false);
    }
  }, [
    contractId,
    deliverablesCacheVersion,
    grade,
    payload,
    previewPreset,
    previewSource,
    sectorId,
    status,
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadPreviewHtml();
    }, 900);
    return () => window.clearTimeout(timer);
  }, [loadPreviewHtml, previewTick]);

  function rasterStatusLabel(): string {
    if (sheetRasterStatus === "READY") return "Livrables prêts (fiche et détaillé)";
    if (sheetRasterStatus === "PARTIAL") return "Livrables partiels (relancer la génération)";
    if (sheetRasterStatus === "FAILED") return "Échec de génération (Chromium / stockage)";
    return "En attente de génération";
  }

  function copyShareMessage() {
    const text = `Bonjour ${payload.employee.fullName},\n\nVoici votre fiche d'embauche (${payload.contract.jobTitle}) :\n${publicShareUrl}\n\nContrat préparé via S·CORP.`;
    void navigator.clipboard.writeText(text).then(() => setMessage("Message type copié."));
  }

  function documentPreviewPanel() {
    return (
      <section className="portal-card p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-white">Aperçu document</h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={`text-xs rounded border px-3 py-1 ${previewPreset === "employee-fiche" ? "border-[var(--scorp-gold)]/50 text-white" : "border-white/20 text-white/80"}`}
              onClick={() => {
                setPreviewPreset("employee-fiche");
                setPreviewTick((t) => t + 1);
              }}
            >
              Fiche
            </button>
            <button
              type="button"
              className={`text-xs rounded border px-3 py-1 ${previewPreset === "certified-full" ? "border-[var(--scorp-gold)]/50 text-white" : "border-white/20 text-white/80"}`}
              onClick={() => {
                setPreviewPreset("certified-full");
                setPreviewTick((t) => t + 1);
              }}
            >
              Complet
            </button>
            {status === "FINAL" ? (
              <>
                <button
                  type="button"
                  className={`text-xs rounded border px-3 py-1 ${previewSource === "html" ? "border-[var(--scorp-gold)]/50 text-white" : "border-white/20 text-white/80"}`}
                  onClick={() => {
                    setPreviewSource("html");
                    setPreviewTick((t) => t + 1);
                  }}
                >
                  Aperçu HTML
                </button>
                <button
                  type="button"
                  className={`text-xs rounded border px-3 py-1 ${previewSource === "deliverable" ? "border-[var(--scorp-gold)]/50 text-white" : "border-white/20 text-white/80"}`}
                  onClick={() => setPreviewSource("deliverable")}
                >
                  Voir le livrable
                </button>
              </>
            ) : null}
            <button
              type="button"
              className="text-xs rounded border border-white/20 px-3 py-1 text-white hover:bg-white/5"
              onClick={() => setPreviewTick((t) => t + 1)}
            >
              Actualiser
            </button>
          </div>
        </div>
        <div className="relative mx-auto max-w-[220mm]">
          {previewLoading && (
            <p className="absolute inset-x-0 top-2 z-10 text-center text-xs text-[var(--scorp-muted)]">
              Mise à jour de l&apos;aperçu…
            </p>
          )}
          {status === "FINAL" && previewSource === "deliverable" ? (
            <div className="max-h-[85vh] overflow-y-auto rounded border border-[color-mix(in_srgb,var(--scorp-gold)_22%,transparent)] bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={deliverablePreviewUrl} alt="Livrable JPEG" className="w-full object-contain" />
            </div>
          ) : (
            <iframe
              title="Aperçu contrat"
              srcDoc={
                previewHtml ||
                "<!DOCTYPE html><html><body style='margin:0;background:#0a0c10;color:#8b95a8;font:12px sans-serif;padding:2rem'>Chargement…</body></html>"
              }
              className="w-full min-h-[800px] rounded border border-[color-mix(in_srgb,var(--scorp-gold)_22%,transparent)] bg-white"
            />
          )}
        </div>
      </section>
    );
  }

  if (status === "FINAL") {
    return (
      <div className="space-y-6 lg:grid lg:grid-cols-[1.15fr_0.85fr] lg:items-start lg:gap-6">
        <div className="space-y-6">
        <div className="portal-card p-6 space-y-4">
          {regenBusy && (
            <p className="text-sm text-white rounded border border-white/20 bg-white/5 px-4 py-3">
              Génération en cours… Ne fermez pas cette page.
            </p>
          )}
          {message && !regenBusy && (
            <p
              className={`text-sm rounded px-4 py-3 ${
                regenFeedbackTone === "error"
                  ? "border border-red-400/40 bg-red-950/30 text-red-100"
                  : regenFeedbackTone === "partial"
                    ? "border border-[var(--scorp-gold)]/45 bg-[color-mix(in_srgb,var(--scorp-gold)_12%,transparent)] text-white"
                    : regenFeedbackTone === "success"
                      ? "border border-emerald-400/35 bg-emerald-950/25 text-emerald-50"
                      : "text-[var(--scorp-muted)]"
              }`}
            >
              {message}
            </p>
          )}
          {deliverablesStale && deliverablesEpoch && (
            <div className="rounded border border-[var(--scorp-gold)]/45 bg-[color-mix(in_srgb,var(--scorp-gold)_12%,transparent)] px-4 py-3 text-sm text-white">
              Images antérieures au modèle du {new Date(deliverablesEpoch).toLocaleString("fr-FR")}. Utilisez «
              Mettre à jour l&apos;image » pour régénérer.
            </div>
          )}
          <p className="text-sm text-[var(--scorp-muted)]">
            Contrat finalisé. Pour modifier, rouvrez le brouillon puis re-finalisez.
          </p>
          <p className="text-xs text-[var(--scorp-muted)]">
            {rasterStatusLabel()}
            {sheetUpdatedAt ? ` · ${new Date(sheetUpdatedAt).toLocaleString("fr-FR")}` : ""}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <DeliverableCard
              title="Fiche · à partager en jeu"
              subtitle="JPEG 1200 px, résumé embauche"
              emphasized
              jpegUrl={publicFicheUrlCached}
              jpegRaw={publicFicheUrl}
              onCopied={() => setMessage("Lien JPEG fiche copié.")}
            />
            <DeliverableCard
              title="Détaillé · dossier / contentieux"
              subtitle="JPEG multi-pages, contrat intégral"
              jpegUrl={publicFullUrlCached}
              jpegRaw={publicFullUrl}
              onCopied={() => setMessage("Lien JPEG détaillé copié.")}
            />
          </div>
          <div className="rounded border border-white/10 p-4 space-y-2">
            <h3 className="text-sm font-medium text-white">Envoyer au salarié</h3>
            <a className="scorp-link text-xs break-all" href={publicShareUrl} target="_blank" rel="noreferrer">
              {publicShareUrl}
            </a>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                className="text-xs rounded border border-white/20 px-3 py-1 text-white hover:bg-white/5"
                onClick={() => void navigator.clipboard.writeText(publicShareUrl).then(() => setMessage("Lien partage copié."))}
              >
                Copier page partage
              </button>
              <button
                type="button"
                className="text-xs rounded border border-white/20 px-3 py-1 text-white hover:bg-white/5"
                onClick={() => copyShareMessage()}
              >
                Copier message type
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            {canReopen && (
              <button
                type="button"
                className="rounded border border-[var(--scorp-gold)]/40 px-4 py-2 text-sm text-white hover:bg-white/5"
                onClick={() => void reopenDraft()}
              >
                Rouvrir le brouillon
              </button>
            )}
            <button
              type="button"
              className="rounded border border-white/20 px-4 py-2 text-sm text-white hover:bg-white/5 disabled:opacity-50"
              disabled={regenBusy}
              onClick={() => void regenSheet()}
            >
              {regenBusy ? "Génération en cours…" : "Mettre à jour l'image"}
            </button>
          </div>
        </div>
        </div>
        <div className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
          {documentPreviewPanel()}
        </div>
      </div>
    );
  }

  const formColumn = (
    <div className="space-y-6">
      {employerKind === "ORGANIZATION" && employerOrg ? (
        <ContractEmployerBanner
          organizationId={employerOrg.id}
          displayName={employerOrg.displayName}
          legalName={employerOrg.legalName}
          legalForm={employerOrg.legalForm}
          representativeName={employerOrg.representativeName}
        />
      ) : null}

      <section className="portal-card p-6 space-y-4">
        <h2 className="text-sm font-medium text-white">Salarié</h2>
        <label className="block text-xs text-[var(--scorp-muted)]">
          Civilité
          <select
            className="portal-field"
            value={payload.employee.civility}
            onChange={(e) => setPayload({ ...payload, employee: { ...payload.employee, civility: e.target.value } })}
          >
            <option value="M.">M.</option>
            <option value="Mme">Mme</option>
          </select>
        </label>
        <label className="block text-xs text-[var(--scorp-muted)]">
          Nom complet
          <input
            className="portal-field"
            value={payload.employee.fullName}
            onChange={(e) => setPayload({ ...payload, employee: { ...payload.employee, fullName: e.target.value } })}
          />
        </label>
        <label className="block text-xs text-[var(--scorp-muted)]">
          Téléphone (ex. 555-7364)
          <input
            className="portal-field"
            placeholder="555-7364"
            value={payload.employee.phoneRp ?? ""}
            onChange={(e) => setPayload({ ...payload, employee: { ...payload.employee, phoneRp: e.target.value } })}
          />
        </label>
        <ContractEmployeeInvite
          contractId={contractId}
          initialInviteUrl={employeeInviteUrl}
          initialExpiresAt={employeeInviteExpiresAt}
          initialSubmittedAt={employeeInviteSubmittedAt}
        />
      </section>

      <section className="portal-card grid gap-4 p-6 sm:grid-cols-2">
        <h2 className="text-sm font-medium text-white sm:col-span-2">Poste</h2>
        <label className="block text-xs text-[var(--scorp-muted)] sm:col-span-2">
          Grade
          <select
            className="portal-field"
            value={grade}
            onChange={(e) => onGradeChange(e.target.value)}
          >
            {grades.map((g) => (
              <option key={g.gradeId} value={g.gradeId}>
                {g.labelFr} · plafond {g.weeklyAmount.toLocaleString("fr-FR")} $ / semaine
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs text-[var(--scorp-muted)]">
          Secteur <span className="text-white">{sectorLabelFr}</span> · plafonds grille en $ / semaine.
        </p>
        <details className="text-xs text-[var(--scorp-muted)]">
          <summary className="cursor-pointer text-[var(--scorp-gold)]">Voir la grille de ce secteur</summary>
          <table className="mt-2 w-full border-collapse">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wide">
                <th className="py-1 pr-2">Grade</th>
                <th className="py-1">Plafond $ / semaine</th>
              </tr>
            </thead>
            <tbody>
              {grades.map((g) => (
                <tr key={g.gradeId} className="border-t border-white/5">
                  <td className="py-1 pr-2 text-white">{g.labelFr}</td>
                  <td className="py-1">{g.weeklyAmount.toLocaleString("fr-FR")} $</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
        <label className="block text-xs text-[var(--scorp-muted)]">
          Intitulé du poste
          <input
            className="portal-field"
            value={payload.contract.jobTitle}
            onChange={(e) =>
              setPayload({ ...payload, contract: { ...payload.contract, jobTitle: e.target.value } })
            }
          />
        </label>
        <label className="block text-xs text-[var(--scorp-muted)]">
          Date du contrat
          <input
            type="date"
            className="portal-field"
            value={payload.contract.contractDate}
            onChange={(e) =>
              setPayload({ ...payload, contract: { ...payload.contract, contractDate: e.target.value } })
            }
          />
        </label>
      </section>

      <section className="portal-card p-6 space-y-4">
        <h2 className="text-sm font-medium text-white">Rémunération</h2>
        <p className="text-sm">
          Max barème : <strong>{weeklyMax.toLocaleString("fr-FR")} $</strong> / semaine
          {selectedGrade ? ` (${selectedGrade.labelFr})` : ""}
        </p>
        {!cabinetPreset && (
          <label className="block text-xs text-[var(--scorp-muted)]">
            Modèle
            <select
              className="portal-field"
              value={compensationModel}
              onChange={(e) => onCompensationModelChange(e.target.value as CompensationModel)}
            >
              {PAY_MODELS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <details className="portal-card border border-white/10 p-3 text-xs text-[var(--scorp-muted)]">
          <summary className="cursor-pointer text-[var(--scorp-gold)]">Comprendre la rémunération</summary>
          <p className="mt-2">{facadePortalContracts.payModelIntro}</p>
          {!cabinetPreset ? (
            <ul className="mt-3 list-disc space-y-2 pl-4">
              {PAY_MODELS.map((m) => {
                const hint =
                  m.value === "FIXED"
                    ? facadePortalContracts.payModelFixed
                    : m.value === "BASE_PLUS_PARTICIPATION"
                      ? facadePortalContracts.payModelBaseParticipation
                      : facadePortalContracts.payModelParticipationOnly;
                return (
                  <li key={m.value}>
                    <span className="text-white">{m.label}</span>
                    <span className="text-[var(--scorp-muted)]"> · {hint}</span>
                  </li>
                );
              })}
            </ul>
          ) : null}
          <ul className="mt-3 list-disc space-y-1 pl-4">
            {facadePortalContracts.payModelBarèmeReminders.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
        {compensationModel === "BASE_PLUS_PARTICIPATION" && (
          <label className="block text-xs text-[var(--scorp-muted)]">
            Base forfaitaire ($ / semaine)
            <input
              type="number"
              min={1}
              className="portal-field"
              value={payload.pay.weeklyBaseAmount ?? ""}
              onChange={(e) =>
                setPayload({
                  ...payload,
                  pay: { ...payload.pay, weeklyBaseAmount: Number(e.target.value) },
                })
              }
            />
          </label>
        )}
        {compensationModel !== "FIXED" && participationClauses.length > 0 && (
          <label className="block text-xs text-[var(--scorp-muted)]">
            Clause participation
            <select
              className="portal-field"
              value={payload.pay.participationClauseId ?? participationClauses[0]?.id}
              onChange={(e) => {
                const clauseId = e.target.value;
                setPayload(
                  syncParticipationClauses(
                    { ...payload, pay: { ...payload.pay, participationClauseId: clauseId } },
                    clauseId,
                  ),
                );
              }}
            >
              {participationClauses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {compensationModel !== "FIXED" && payload.pay.participationClauseId ? (
          <ParticipationClauseParams
            clauseId={payload.pay.participationClauseId}
            catalog={clauseCatalog}
            payload={payload}
            setPayload={setPayload}
            readOnly={status !== "DRAFT"}
          />
        ) : null}
        {isManagerPlus && (
          <>
            <label className="block text-xs text-[var(--scorp-muted)]">
              {compensationModel === "FIXED" ? "Override salaire ($)" : "Override plafond max ($)"}
              <input
                type="number"
                className="portal-field"
                value={compensationModel === "FIXED" ? payload.pay.weeklyAmount : weeklyMax}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setPayload({
                    ...payload,
                    pay: {
                      ...payload.pay,
                      weeklyAmount: compensationModel === "FIXED" ? val : payload.pay.weeklyAmount,
                      weeklyMaxAmount: compensationModel === "FIXED" ? val : val,
                      salaryOverrideConfirmed: false,
                    },
                  });
                }}
              />
            </label>
            <label className="block text-xs text-[var(--scorp-muted)]">
              Motif override
              <input
                className="portal-field"
                value={payload.pay.salaryOverrideReason ?? ""}
                onChange={(e) =>
                  setPayload({ ...payload, pay: { ...payload.pay, salaryOverrideReason: e.target.value } })
                }
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-[var(--scorp-muted)]">
              <input
                type="checkbox"
                checked={Boolean(payload.pay.salaryOverrideConfirmed)}
                onChange={(e) =>
                  setPayload({ ...payload, pay: { ...payload.pay, salaryOverrideConfirmed: e.target.checked } })
                }
              />
              Je confirme le salaire hors barème
            </label>
          </>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={Boolean(payload.pay.trialEnabled)}
            onChange={(e) => setPayload({ ...payload, pay: { ...payload.pay, trialEnabled: e.target.checked } })}
          />
          Période d&apos;essai
        </label>
        {payload.pay.trialEnabled && (
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-[var(--scorp-muted)]">
              Semaines
              <input
                type="number"
                min={1}
                className="portal-field"
                value={payload.pay.trialWeeks ?? 2}
                onChange={(e) =>
                  setPayload({ ...payload, pay: { ...payload.pay, trialWeeks: Number(e.target.value) } })
                }
              />
            </label>
            <label className="text-xs text-[var(--scorp-muted)]">
              $ / semaine (essai)
              <input
                type="number"
                className="portal-field"
                value={payload.pay.trialWeeklyAmount ?? payload.pay.weeklyAmount}
                onChange={(e) =>
                  setPayload({ ...payload, pay: { ...payload.pay, trialWeeklyAmount: Number(e.target.value) } })
                }
              />
            </label>
          </div>
        )}
      </section>

      <ContractClauseOptions
        clauses={clauses}
        catalog={clauseCatalog}
        payload={payload}
        setPayload={setPayload}
        readOnly={status !== "DRAFT"}
      />
      <section className="portal-card p-6 space-y-3">
        <label className="block text-xs text-[var(--scorp-muted)]">
          Avocat certificateur
          <input
            className="portal-field"
            value={payload.firm.signingLawyerName}
            disabled={status !== "DRAFT"}
            onChange={(e) => setPayload({ ...payload, firm: { signingLawyerName: e.target.value } })}
          />
        </label>
      </section>
      {canDelete ? (
        <ContractDeletePanel
          contractId={contractId}
          confirmLabel={deleteConfirmLabel}
          redirectHref={
            payload.employer.organizationId
              ? `/portal/tools/contracts/org/${payload.employer.organizationId}?tab=personnel`
              : "/portal/tools/contracts/all"
          }
        />
      ) : null}

      {errors.length > 0 && (
        <ul className="text-sm text-red-300/90 list-disc pl-5">
          {errors.map((err) => (
            <li key={`${err.field}-${err.message}`}>{validationErrorLabel(err)}</li>
          ))}
        </ul>
      )}
      {message && <p className="text-sm text-[var(--scorp-muted)]">{message}</p>}

      <p className="text-xs text-[var(--scorp-muted)]">
        Le PDF certifié public et les JPEG apparaissent après finalisation et génération des livrables.
      </p>

      {finalizeBusy ? (
        <p className="text-sm text-white rounded border border-white/20 bg-white/5 px-4 py-3">
          Finalisation et génération des images en cours… Ne fermez pas cette page.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="rounded border border-[var(--scorp-gold)]/40 px-4 py-2 text-sm text-white hover:bg-white/5"
          disabled={saving || finalizeBusy}
          onClick={() => void saveDraft()}
        >
          Enregistrer
        </button>
        <a
          className={`rounded border border-white/20 px-4 py-2 text-sm text-white hover:bg-white/5 ${finalizeBusy ? "pointer-events-none opacity-50" : ""}`}
          href={`/api/portal/contracts/${contractId}/pdf?format=html&preset=full-legal`}
          target="_blank"
          rel="noreferrer"
          aria-disabled={finalizeBusy}
        >
          Version longue
        </a>
        <button
          type="button"
          className="rounded bg-[var(--scorp-gold)]/90 px-4 py-2 text-sm text-black font-medium disabled:opacity-50"
          disabled={finalizeBusy}
          onClick={() => void finalize()}
        >
          {finalizeBusy ? "Finalisation en cours…" : "Finaliser"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <p className="text-xs text-[var(--scorp-muted)] lg:col-span-2">
        Brouillon contractuel · contenu conforme C.T.S.A. En cas de litige, consultez un avocat du cabinet.
      </p>
      <div className="lg:grid lg:grid-cols-[1.15fr_0.85fr] lg:items-start lg:gap-6">
        <div className="space-y-6">{formColumn}</div>
        <div className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
          {documentPreviewPanel()}
        </div>
      </div>
    </div>
  );
}