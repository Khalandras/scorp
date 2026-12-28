"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { SectorOfferingPreset } from "@/lib/b2b/sector-offerings-catalog";
import { b2bCreditorIbanDisplay } from "@/lib/b2b/b2b-creditor-iban";
import type { SelectedOfferingLine } from "@/lib/b2b/b2b-org-prefill";
import { B2bCounterpartyPicker } from "@/components/portal/b2b/B2bCounterpartyPicker";
import { B2bInvitePanel } from "@/components/portal/b2b/B2bInvitePanel";
import { B2bActivationPanel } from "@/components/portal/b2b/B2bActivationPanel";
import { B2bDeliverablesPanel } from "@/components/portal/b2b/B2bDeliverablesPanel";
import { B2bConventionWizardNav } from "@/components/portal/b2b/B2bConventionWizardNav";
import { B2bConventionPreviewPanel } from "@/components/portal/b2b/B2bConventionPreviewPanel";
import { B2B_QUICK_CLAUSE_TEMPLATES, mergeQuickClause } from "@/lib/b2b/b2b-standard-clauses";
import {
  B2B_QUICK_START_PRESETS,
  getB2bQuickStartPreset,
  type B2bQuickStartPresetId,
} from "@/lib/b2b/b2b-quick-start-presets";
import { B2bNextStepBanner } from "@/components/portal/b2b/B2bNextStepBanner";
import { b2bClientErrorMessage } from "@/lib/b2b/b2b-client-errors";
import { formatB2bSelectedLineSummary } from "@/lib/b2b/b2b-line-display";
import { facadePortalB2b } from "@/content/facade";
import {
  STATUS_LABELS,
  WIZARD_STEP_ORDER,
  canOpenStep,
  completedSteps,
  deriveWizardStep,
  getNextStepMessage,
  type NextStepAction,
  type WizardStepId,
} from "@/lib/b2b/b2b-convention-wizard";
import type { B2bCustomArticle } from "@/lib/b2b/b2b-line-types";
import { defaultLineType, type B2bOfferingDirection, type B2bOfferingLineType } from "@/lib/b2b/b2b-line-types";
import {
  formatOrgOfferingChipLabel,
  orgOfferingToSelectedLine,
  selectedLineToOrgOfferingDraft,
  type OrgOfferingRow,
} from "@/lib/b2b/org-offering-line";
import type { OrgServiceOfferingApprovalStatus } from "@khalandras/db-scorp";

type SectorOption = { id: string; labelFr: string };

type AgreementPayload = {
  id: string;
  status: string;
  title: string;
  updatedAt?: string;
  counterpartySharedAt?: string | null;
  authorOrgId: string;
  counterpartyOrgId: string;
  payerOrgId: string;
  sectorId: string;
  params: Record<string, unknown>;
  selectedOfferings: SelectedOfferingLine[];
  customArticlesJson?: B2bCustomArticle[];
  activationMode?: string;
  cabinetVisaPolicy?: string;
  cabinetVisaStatus?: string;
  sheetPageCount?: number | null;
  printerUrl?: string | null;
  authorOrg?: { displayName: string; legalName: string };
  counterpartyOrg?: { displayName: string; legalName: string };
  payerOrg?: { displayName: string };
  matterId?: string | null;
};

type CatalogOffering = OrgOfferingRow & {
  approvalStatus: OrgServiceOfferingApprovalStatus;
  active: boolean;
};

type B2bActivationMode = "ASYNC" | "CO_PRESENT_ATTEST" | "CO_PRESENT_DUAL";
type B2bCabinetVisaPolicy = "NONE" | "OPTIONAL_AFTER" | "REQUIRED_BEFORE_ACTIVE";

function clientError(code: string | undefined, messageFr?: string): string {
  if (messageFr?.trim()) return messageFr.trim();
  return b2bClientErrorMessage(code) || "Action refusée.";
}

const ACTIVATION_MODE_OPTIONS: { mode: B2bActivationMode; label: string; desc: string }[] = [
  {
    mode: "ASYNC",
    label: facadePortalB2b.activationAsync,
    desc: facadePortalB2b.activationModeDescAsync,
  },
  {
    mode: "CO_PRESENT_ATTEST",
    label: facadePortalB2b.activationCoPresentAttest,
    desc: facadePortalB2b.activationModeDescAttest,
  },
  {
    mode: "CO_PRESENT_DUAL",
    label: facadePortalB2b.activationCoPresentDual,
    desc: facadePortalB2b.activationModeDescDual,
  },
];

export function B2bAgreementFormBuilder({
  agreementId,
  authorOrgId,
  authorOrgName,
  authorDefaultSectorId,
  sectors,
  initial,
  reselectPartyB = false,
  showStaffPreview = false,
  counterpartyViewer = false,
}: {
  agreementId?: string;
  authorOrgId: string;
  authorOrgName: string;
  authorDefaultSectorId?: string | null;
  sectors: SectorOption[];
  initial?: AgreementPayload;
  reselectPartyB?: boolean;
  showStaffPreview?: boolean;
  counterpartyViewer?: boolean;
}) {
  const router = useRouter();
  const defaultSector =
    authorDefaultSectorId && sectors.some((s) => s.id === authorDefaultSectorId)
      ? authorDefaultSectorId
      : (sectors[0]?.id ?? "");

  const [counterpartyId, setCounterpartyId] = useState(() =>
    reselectPartyB ? "" : (initial?.counterpartyOrgId ?? ""),
  );
  const [partyBRepresentativeName, setPartyBRepresentativeName] = useState(() => {
    const fromParams = initial?.params?.partyBRepresentativeName;
    if (typeof fromParams === "string" && fromParams.trim()) return fromParams.trim();
    return "";
  });
  const [payerOrgId, setPayerOrgId] = useState(initial?.payerOrgId ?? authorOrgId);
  const [sectorId, setSectorId] = useState(initial?.sectorId ?? defaultSector);
  const [remisePercent, setRemisePercent] = useState(Number(initial?.params?.remisePercent ?? 0));
  const [dureeSemaines, setDureeSemaines] = useState(() => {
    const w = initial?.params?.dureeSemaines;
    if (typeof w === "number" && w >= 1) return w;
    const m = initial?.params?.dureeMois;
    if (typeof m === "number" && m > 0) return Math.max(1, Math.round(m * 4.33));
    return 4;
  });
  const [contractDate, setContractDate] = useState(String(initial?.params?.contractDate ?? ""));
  const [partyAIban, setPartyAIban] = useState(String(initial?.params?.partyAIban ?? ""));
  const [partyBIban, setPartyBIban] = useState(String(initial?.params?.partyBIban ?? ""));
  const [selected, setSelected] = useState<SelectedOfferingLine[]>(initial?.selectedOfferings ?? []);
  const [adHocDraft, setAdHocDraft] = useState({
    label: "",
    unitPrice: "",
    lineType: "money" as B2bOfferingLineType,
    quotaQuantity: "1",
    periodLabel: "mois",
    discountPercent: "",
  });
  const isNewConvention = !initial?.id;
  const [activationMode, setActivationMode] = useState<B2bActivationMode | null>(
    (initial?.activationMode as B2bActivationMode) ?? (isNewConvention ? "CO_PRESENT_ATTEST" : null),
  );
  const [cabinetVisaPolicy, setCabinetVisaPolicy] = useState<B2bCabinetVisaPolicy>(() => {
    if (initial?.cabinetVisaPolicy) return initial.cabinetVisaPolicy as B2bCabinetVisaPolicy;
    return isNewConvention ? "NONE" : "REQUIRED_BEFORE_ACTIVE";
  });
  const [requestScorpCert, setRequestScorpCert] = useState(
    initial?.cabinetVisaPolicy === "OPTIONAL_AFTER" ||
      initial?.cabinetVisaPolicy === "REQUIRED_BEFORE_ACTIVE",
  );
  const [activeAmendMode, setActiveAmendMode] = useState(false);
  const [activeWizardStep, setActiveWizardStep] = useState<WizardStepId>("partner");
  const [customArticles, setCustomArticles] = useState<B2bCustomArticle[]>(
    (initial?.customArticlesJson as B2bCustomArticle[]) ?? [],
  );
  const [articleDraft, setArticleDraft] = useState({ title: "", body: "" });
  const [coPresentNote, setCoPresentNote] = useState("");
  const [coPresentAttested, setCoPresentAttested] = useState(false);
  const [sectorPresets, setSectorPresets] = useState<SectorOfferingPreset[]>([]);
  const [catalog, setCatalog] = useState<CatalogOffering[]>([]);
  const [counterpartyCatalog, setCounterpartyCatalog] = useState<CatalogOffering[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [agreement, setAgreement] = useState<AgreementPayload | null>(initial ?? null);
  const [matterId, setMatterId] = useState<string | null>(initial?.matterId ?? null);
  const [matterSearch, setMatterSearch] = useState("");
  const [matterOptions, setMatterOptions] = useState<{ id: string; label: string }[]>([]);
  const [counterpartyLacksOwner, setCounterpartyLacksOwner] = useState(false);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [previewNonce, setPreviewNonce] = useState(0);
  const liveUpdatedAtRef = useRef<string | null>(
    initial?.updatedAt ? new Date(initial.updatedAt).toISOString() : null,
  );
  const [partnerUpdatingBanner, setPartnerUpdatingBanner] = useState(false);

  const id = agreement?.id ?? agreementId;

  useEffect(() => {
    if (!counterpartyViewer || !id) return;
    let cancelled = false;
    const poll = async () => {
      const res = await fetch(`/api/portal/b2b/agreements/${id}`);
      if (!res.ok || cancelled) return;
      const data = (await res.json()) as { agreement?: AgreementPayload & { updatedAt?: string } };
      const row = data.agreement;
      if (!row?.updatedAt) return;
      const remote = new Date(row.updatedAt).toISOString();
      if (liveUpdatedAtRef.current && remote !== liveUpdatedAtRef.current) {
        setPartnerUpdatingBanner(true);
        setAgreement((prev) => (prev ? { ...prev, ...row } : prev));
        setPreviewNonce((n) => n + 1);
        window.setTimeout(() => setPartnerUpdatingBanner(false), 8000);
      }
      liveUpdatedAtRef.current = remote;
    };
    void poll();
    const t = window.setInterval(() => void poll(), 12_000);
    return () => {
      cancelled = true;
      window.clearInterval(t);
    };
  }, [counterpartyViewer, id]);

  const wizardSnap = useMemo(
    () => ({
      counterpartyId,
      agreementId: id,
      status: agreement?.status,
    }),
    [counterpartyId, id, agreement?.status],
  );

  const wizardCompleted = useMemo(() => completedSteps(wizardSnap), [wizardSnap]);
  const canOpenWizardStep = useCallback((step: WizardStepId) => canOpenStep(step, wizardSnap), [wizardSnap]);

  useEffect(() => {
    if (!initial) return;
    setActiveWizardStep(
      deriveWizardStep({
        counterpartyId: initial.counterpartyOrgId,
        agreementId: initial.id,
        status: initial.status,
      }),
    );
  }, [initial]);

  const nextStepMessage = agreement
    ? getNextStepMessage({
        status: agreement.status,
        activationMode: agreement.activationMode ?? activationMode,
        cabinetVisaPolicy: agreement.cabinetVisaPolicy ?? cabinetVisaPolicy,
        cabinetVisaStatus: agreement.cabinetVisaStatus,
      })
    : null;

  const modeLocked = agreement ? agreement.status !== "DRAFT" : false;

  function handleNextStepAction(action: NextStepAction) {
    if (action === "scroll_documents") {
      setActiveWizardStep("documents");
      return;
    }
    if (action === "scroll_validate" || action === "scroll_invite") {
      setActiveWizardStep("validate");
      window.requestAnimationFrame(() => {
        document.getElementById("b2b-validate")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  function goWizardNext() {
    const idx = WIZARD_STEP_ORDER.indexOf(activeWizardStep);
    const next = WIZARD_STEP_ORDER[idx + 1];
    if (next && canOpenWizardStep(next)) setActiveWizardStep(next);
  }

  async function goWizardContinue() {
    if (activeWizardStep === "partner") {
      if (!counterpartyId || counterpartyId === authorOrgId) {
        setMessage("Choisissez une entreprise partenaire distincte.");
        return;
      }
      if (!sectorReady) {
        setMessage("Choisissez un secteur d'activité.");
        return;
      }
      const saved = await saveDraft();
      if (!saved) return;
    }
    if (activeWizardStep === "content") {
      const saved = await saveDraft();
      if (!saved) return;
      setPreviewNonce((n) => n + 1);
    }
    goWizardNext();
  }

  function goWizardBack() {
    const idx = WIZARD_STEP_ORDER.indexOf(activeWizardStep);
    const prev = WIZARD_STEP_ORDER[idx - 1];
    if (prev) setActiveWizardStep(prev);
  }

  const payerOptions = useMemo(
    () =>
      [
        { id: authorOrgId, label: `A · ${authorOrgName}` },
        counterpartyId ? { id: counterpartyId, label: "B · contrepartie" } : null,
      ].filter(Boolean) as { id: string; label: string }[],
    [authorOrgId, authorOrgName, counterpartyId],
  );

  const loadCatalog = useCallback(async () => {
    const res = await fetch(`/api/portal/b2b/org-service-offerings?organizationId=${encodeURIComponent(authorOrgId)}`);
    if (!res.ok) return;
    const data = await res.json();
    setCatalog((data.offerings as CatalogOffering[]).filter((o) => o.active));
  }, [authorOrgId]);

  const loadCounterpartyCatalog = useCallback(async () => {
    if (!counterpartyId || !id || counterpartyId === authorOrgId) {
      setCounterpartyCatalog([]);
      return;
    }
    const q = new URLSearchParams({
      organizationId: counterpartyId,
      counterpartyForAgreementId: id,
    });
    const res = await fetch(`/api/portal/b2b/org-service-offerings?${q}`);
    if (!res.ok) {
      setCounterpartyCatalog([]);
      return;
    }
    const data = await res.json();
    setCounterpartyCatalog(data.offerings as CatalogOffering[]);
  }, [authorOrgId, counterpartyId, id]);

  const loadSectorPresets = useCallback(async () => {
    const res = await fetch(`/api/portal/b2b/sector-offerings?sectorId=${encodeURIComponent(sectorId)}`);
    if (!res.ok) {
      setSectorPresets([]);
      return;
    }
    const data = await res.json();
    setSectorPresets(data.offerings as SectorOfferingPreset[]);
  }, [sectorId]);

  const refreshAgreement = useCallback(async () => {
    if (!id) return;
    const res = await fetch(`/api/portal/b2b/agreements/${id}`);
    if (!res.ok) return;
    const data = await res.json();
    const a = data.agreement as AgreementPayload & { customArticlesJson?: B2bCustomArticle[] };
    setAgreement(a);
    if (Array.isArray(a.customArticlesJson)) setCustomArticles(a.customArticlesJson);
    if (a.activationMode) setActivationMode(a.activationMode as B2bActivationMode);
    if (a.cabinetVisaPolicy) setCabinetVisaPolicy(a.cabinetVisaPolicy as B2bCabinetVisaPolicy);
    if (a.matterId !== undefined) setMatterId(a.matterId ?? null);
  }, [id]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    void loadCounterpartyCatalog();
  }, [loadCounterpartyCatalog]);

  useEffect(() => {
    void loadSectorPresets();
  }, [loadSectorPresets]);

  useEffect(() => {
    if (id && !initial) void refreshAgreement();
  }, [id, initial, refreshAgreement]);

  useEffect(() => {
    if (matterSearch.trim().length < 2) {
      setMatterOptions([]);
      return;
    }
    const t = window.setTimeout(() => {
      void fetch(`/api/portal/command-search?q=${encodeURIComponent(matterSearch.trim())}`)
        .then((r) => r.json())
        .then((d) => {
          setMatterOptions(
            (d.matters as { id: string; label: string }[] | undefined)?.map((m) => ({
              id: m.id,
              label: m.label,
            })) ?? [],
          );
        })
        .catch(() => setMatterOptions([]));
    }, 200);
    return () => window.clearTimeout(t);
  }, [matterSearch]);

  const sectorReady = sectors.length > 0 && Boolean(sectorId);

  type SaveOverrides = {
    activationMode?: B2bActivationMode;
    cabinetVisaPolicy?: B2bCabinetVisaPolicy;
  };

  function buildSaveBody(overrides?: SaveOverrides) {
    const mode = overrides?.activationMode ?? activationMode ?? "CO_PRESENT_ATTEST";
    let visa = overrides?.cabinetVisaPolicy;
    if (!visa) {
      if (mode === "ASYNC") visa = cabinetVisaPolicy;
      else if (requestScorpCert) visa = "OPTIONAL_AFTER";
      else visa = "NONE";
    }
    return {
      authorOrgId,
      counterpartyOrgId: counterpartyId,
      payerOrgId,
      sectorId,
      params: {
        contractDate: contractDate || new Date().toISOString().slice(0, 10),
        remisePercent,
        dureeSemaines,
        modules: { remises: remisePercent > 0 },
        ...(partyBRepresentativeName.trim()
          ? { partyBRepresentativeName: partyBRepresentativeName.trim() }
          : {}),
        ...(partyAIban.trim() ? { partyAIban: partyAIban.trim() } : {}),
        ...(partyBIban.trim() ? { partyBIban: partyBIban.trim() } : {}),
      },
      selectedOfferings: selected,
      customArticles: customArticles,
      activationMode: mode,
      cabinetVisaPolicy: visa,
      matterId: matterId || null,
    };
  }

  async function saveDraft(overrides?: SaveOverrides): Promise<string | false> {
    if (status === "ACTIVE" && !activeAmendMode) {
      setMessage(facadePortalB2b.activeAmendEnableFirst);
      return false;
    }
    if (!sectorReady) {
      setMessage("Choisissez un secteur d'activité.");
      setActiveWizardStep("partner");
      return false;
    }
    if (!counterpartyId || counterpartyId === authorOrgId) {
      setMessage("Choisissez une contrepartie distincte.");
      setActiveWizardStep("partner");
      return false;
    }
    setBusy(true);
    setMessage(null);
    const body = buildSaveBody(overrides);
    try {
      const res = await fetch(id ? `/api/portal/b2b/agreements/${id}` : "/api/portal/b2b/agreements", {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(clientError(data.error as string, data.messageFr as string | undefined));
        return false;
      }
      setAgreement(data.agreement);
      if (!id) router.replace(`/portal/conventions/${data.agreement.id}`);
      else await refreshAgreement();
      setMessage(status === "ACTIVE" ? facadePortalB2b.activeAmendSaved : "Brouillon enregistré.");
      return data.agreement.id as string;
    } finally {
      setBusy(false);
    }
  }

  async function duplicateAgreement() {
    if (!id) return;
    setBusy(true);
    const res = await fetch(`/api/portal/b2b/agreements/${id}/duplicate`, { method: "POST" });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setMessage(data.error ?? "Duplication refusée");
      return;
    }
    router.push(data.redirectPath ?? `/portal/conventions/${data.agreement.id}?reselectB=1`);
  }

  function applyQuickStart(presetId: B2bQuickStartPresetId) {
    const preset = getB2bQuickStartPreset(presetId);
    if (!preset) return;
    setSectorId(preset.sectorId);
    setSelected(preset.selectedOfferings.map((l) => ({ ...l, id: `${l.id}-${Date.now()}` })));
    setCustomArticles(preset.customArticles.map((a, i) => ({ ...a, sortOrder: i })));
    setActiveWizardStep("content");
    setMessage(facadePortalB2b.quickStartApplied);
  }

  async function concludeAndActivate() {
    if (!coPresentAttested) {
      setMessage(clientError("attestation_required"));
      return;
    }
    const visa: B2bCabinetVisaPolicy = requestScorpCert ? "OPTIONAL_AFTER" : "NONE";
    const savedId = await saveDraft({
      activationMode: "CO_PRESENT_ATTEST",
      cabinetVisaPolicy: visa,
    });
    if (!savedId) return;
    const agreementId = savedId;
    setBusy(true);
    const res = await fetch(`/api/portal/b2b/agreements/${agreementId}/activate-attest`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        coPresentAttested: true,
        coPresentNote: coPresentNote || undefined,
      }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setMessage(clientError(data.error as string, data.messageFr as string | undefined));
      return;
    }
    setAgreement(data.agreement);
    setActiveWizardStep("documents");
    if (data.deliverablesWarning) {
      setMessage(clientError(String(data.deliverablesWarning)));
    } else {
      setMessage(facadePortalB2b.concludeActivateDone);
    }
  }

  async function transition(path: string, body?: Record<string, unknown>) {
    if (!id) return;
    setBusy(true);
    setMessage(null);
    const res = await fetch(`/api/portal/b2b/agreements/${id}/${path}`, {
      method: "POST",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setMessage(clientError(data.error as string, data.messageFr as string | undefined));
      return;
    }
    setAgreement(data.agreement);
    setMessage("Statut mis à jour.");
  }

  function removeLine(lineId: string) {
    setSelected((prev) => prev.filter((l) => l.id !== lineId));
  }

  function addSectorLine(preset: SectorOfferingPreset) {
    const price = preset.defaultUnitPrice ?? 0;
    setSelected((prev) => [
      ...prev,
      {
        kind: "cabinet_sector",
        id: `sector-${preset.grilleLineId}-${Date.now()}`,
        grilleLineId: preset.grilleLineId,
        label: preset.label,
        unitPrice: price,
        unit: "forfait",
        quantity: 1,
      },
    ]);
  }

  function addCatalogLine(o: CatalogOffering, direction: B2bOfferingDirection) {
    setSelected((prev) => [...prev, orgOfferingToSelectedLine(o, direction)]);
  }

  function addAdHocLine(direction: B2bOfferingDirection) {
    if (!adHocDraft.label.trim()) return;
    const lt = adHocDraft.lineType;
    const base = {
      kind: "ad_hoc" as const,
      id: `adhoc-${Date.now()}`,
      label: adHocDraft.label.trim(),
      lineType: lt,
      direction,
      unit: "forfait",
      quantity: 1,
    };
    if (lt === "money") {
      const price = Number(adHocDraft.unitPrice);
      if (!Number.isFinite(price)) return;
      setSelected((prev) => [...prev, { ...base, unitPrice: Math.round(price) }]);
    } else if (lt === "in_kind_quota") {
      setSelected((prev) => [
        ...prev,
        {
          ...base,
          unitPrice: 0,
          quotaQuantity: Number(adHocDraft.quotaQuantity) || 1,
          periodLabel: adHocDraft.periodLabel || "mois",
          serviceLabel: adHocDraft.label.trim(),
        },
      ]);
    } else if (lt === "discount") {
      const pct = Number(adHocDraft.discountPercent || adHocDraft.unitPrice);
      if (!Number.isFinite(pct)) return;
      setSelected((prev) => [...prev, { ...base, unitPrice: 0, discountPercent: pct }]);
    } else if (lt === "in_kind_credit") {
      const cap = Number(adHocDraft.unitPrice);
      if (!Number.isFinite(cap) || cap <= 0) return;
      setSelected((prev) => [
        ...prev,
        { ...base, unitPrice: cap, creditAmountUsd: cap },
      ]);
    } else if (lt === "custom_article") {
      setSelected((prev) => [
        ...prev,
        { ...base, unitPrice: 0, articleBody: adHocDraft.unitPrice || adHocDraft.periodLabel },
      ]);
    }
    setAdHocDraft({
      label: "",
      unitPrice: "",
      lineType: "money",
      quotaQuantity: "1",
      periodLabel: "mois",
      discountPercent: "",
    });
  }

  function addQuickAdvantageDiscount(direction: B2bOfferingDirection = "a_to_b") {
    setSelected((prev) => [
      ...prev,
      {
        kind: "ad_hoc" as const,
        id: `adhoc-${Date.now()}`,
        label: direction === "b_to_a" ? "Remise partenaire 10 % (B vers A)" : "Remise partenaire 10 %",
        lineType: "discount" as const,
        direction,
        unit: "forfait",
        quantity: 1,
        unitPrice: 0,
        discountPercent: 10,
      },
    ]);
  }

  function addQuickPayment30Article() {
    const paramBag = agreement?.params ?? initial?.params ?? {};
    const creditorIban = b2bCreditorIbanDisplay(payerOrgId, authorOrgId, {
      ...paramBag,
      partyAIban,
      partyBIban,
    });
    const ibanBit = creditorIban
      ? ` par virement sur l'IBAN **${creditorIban}**`
      : " par virement sur l'IBAN de la partie créancière";
    setCustomArticles((prev) => [
      ...prev,
      {
        id: `art-pay-${Date.now()}`,
        title: "Délai de paiement",
        body: `Les factures liées aux prestations seront réglées sous trente (30) jours ouvrés à réception${ibanBit}.`,
        sortOrder: prev.length,
      },
    ]);
  }

  function addQuickFreeServices(direction: B2bOfferingDirection = "a_to_b") {
    setSelected((prev) => [
      ...prev,
      {
        kind: "ad_hoc" as const,
        id: `adhoc-${Date.now()}`,
        label: "Prestations offertes",
        lineType: "in_kind_quota" as const,
        direction,
        unit: "forfait",
        quantity: 1,
        unitPrice: 0,
        quotaQuantity: 2,
        periodLabel: "mois",
        serviceLabel: "Prestations offertes",
      },
    ]);
  }

  function lineOfferedByLabel(line: SelectedOfferingLine): string {
    if (line.direction === "b_to_a") return `Offert par ${counterpartyName}`;
    return `Offert par ${authorOrgName}`;
  }

  function addCustomArticle() {
    if (!articleDraft.title.trim() || !articleDraft.body.trim()) return;
    setCustomArticles((prev) => [
      ...prev,
      {
        id: `art-${Date.now()}`,
        title: articleDraft.title.trim(),
        body: articleDraft.body.trim(),
        sortOrder: prev.length,
      },
    ]);
    setArticleDraft({ title: "", body: "" });
  }

  function visaPolicyForMode(mode: typeof activationMode): typeof cabinetVisaPolicy {
    if (mode === "ASYNC") return "REQUIRED_BEFORE_ACTIVE";
    return "NONE";
  }

  async function saveAdHocAsOffering(line: SelectedOfferingLine) {
    const draft = selectedLineToOrgOfferingDraft(line);
    setBusy(true);
    await fetch("/api/portal/b2b/org-service-offerings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        organizationId: authorOrgId,
        label: draft.label,
        description: draft.description,
        lineType: draft.lineType,
        unitPrice: draft.unitPrice,
        termsJson: draft.termsJson,
      }),
    });
    setBusy(false);
    await loadCatalog();
    setMessage("Offre enregistrée dans le catalogue. Soumettez-la au cabinet depuis le dossier structure.");
  }

  const status = agreement?.status ?? "DRAFT";
  const canConclude =
    Boolean(counterpartyId) &&
    counterpartyId !== authorOrgId &&
    (selected.length > 0 || customArticles.length > 0) &&
    status === "DRAFT";
  const effectiveMode = (agreement?.activationMode ?? activationMode ?? "CO_PRESENT_ATTEST") as B2bActivationMode;
  const useDefaultSignPath = effectiveMode === "CO_PRESENT_ATTEST" && status === "DRAFT";

  function renderAdHocRow(direction: B2bOfferingDirection) {
    return (
      <>
        {effectiveMode === "ASYNC" ? (
          <p className="mt-2 text-xs text-amber-100">{facadePortalB2b.adHocWarning}</p>
        ) : (
          <p className="mt-2 text-xs text-[var(--scorp-muted)]">{facadePortalB2b.adHocAllowedCoPresent}</p>
        )}
        <div className="mt-2 flex flex-wrap gap-2">
          <select
            className="scorp-field text-sm"
            value={adHocDraft.lineType}
            onChange={(e) => setAdHocDraft((d) => ({ ...d, lineType: e.target.value as B2bOfferingLineType }))}
          >
            <option value="money">{facadePortalB2b.lineTypeMoney}</option>
            <option value="in_kind_quota">{facadePortalB2b.lineTypeInKindQuota}</option>
            <option value="in_kind_credit">{facadePortalB2b.lineTypeInKindCredit}</option>
            <option value="discount">{facadePortalB2b.lineTypeDiscount}</option>
            <option value="custom_article">{facadePortalB2b.lineTypeCustomArticle}</option>
          </select>
          <input
            className="scorp-field text-sm"
            placeholder="Libellé"
            value={adHocDraft.label}
            onChange={(e) => setAdHocDraft((d) => ({ ...d, label: e.target.value }))}
          />
          {adHocDraft.lineType === "money" ? (
            <input
              className="scorp-field w-28 text-sm"
              placeholder="USD"
              inputMode="numeric"
              value={adHocDraft.unitPrice}
              onChange={(e) => setAdHocDraft((d) => ({ ...d, unitPrice: e.target.value }))}
            />
          ) : null}
          {adHocDraft.lineType === "in_kind_quota" ? (
            <>
              <input
                className="scorp-field w-20 text-sm"
                placeholder="Qté"
                value={adHocDraft.quotaQuantity}
                onChange={(e) => setAdHocDraft((d) => ({ ...d, quotaQuantity: e.target.value }))}
              />
              <input
                className="scorp-field w-24 text-sm"
                placeholder="Période"
                value={adHocDraft.periodLabel}
                onChange={(e) => setAdHocDraft((d) => ({ ...d, periodLabel: e.target.value }))}
              />
            </>
          ) : null}
          {adHocDraft.lineType === "in_kind_credit" ? (
            <input
              className="scorp-field w-28 text-sm"
              placeholder="Plafond USD"
              inputMode="numeric"
              value={adHocDraft.unitPrice}
              onChange={(e) => setAdHocDraft((d) => ({ ...d, unitPrice: e.target.value }))}
            />
          ) : null}
          {adHocDraft.lineType === "discount" ? (
            <input
              className="scorp-field w-20 text-sm"
              placeholder="%"
              value={adHocDraft.discountPercent}
              onChange={(e) => setAdHocDraft((d) => ({ ...d, discountPercent: e.target.value }))}
            />
          ) : null}
          <button type="button" className="scorp-btn-secondary text-sm" onClick={() => addAdHocLine(direction)}>
            Ajouter
          </button>
        </div>
      </>
    );
  }
  const hasDiscountLines = selected.some((l) => defaultLineType(l) === "discount");
  const editable = !counterpartyViewer && (status === "DRAFT" || status === "ACTIVE");
  const contentEditable =
    !counterpartyViewer && (status === "DRAFT" || (status === "ACTIVE" && activeAmendMode));
  const partnerEditable = !counterpartyViewer && status === "DRAFT";
  const counterpartyName =
    agreement?.counterpartyOrg?.displayName ?? initial?.counterpartyOrg?.displayName ?? "la contrepartie";
  const sharedAt = agreement?.counterpartySharedAt ?? initial?.counterpartySharedAt;

  async function shareWithCounterparty() {
    if (!id) return;
    setBusy(true);
    setMessage(null);
    const res = await fetch(`/api/portal/b2b/agreements/${id}/share-with-counterparty`, { method: "POST" });
    const data = (await res.json()) as { agreement?: AgreementPayload; error?: string };
    setBusy(false);
    if (!res.ok) {
      setMessage(clientError(data.error));
      return;
    }
    if (data.agreement) {
      setAgreement((prev) => ({ ...(prev ?? {}), ...data.agreement } as AgreementPayload));
    }
    setMessage(facadePortalB2b.shareWithCounterpartyDone);
  }

  const catalogManageHref = `/portal/tools/contracts/org/${encodeURIComponent(authorOrgId)}?tab=partenaires`;

  const wizardNav = (
    <B2bConventionWizardNav
      activeStep={activeWizardStep}
      completedSteps={wizardCompleted}
      canOpen={canOpenWizardStep}
      onSelectStep={setActiveWizardStep}
    />
  );

  const wizardNavFooter = (opts?: { showContinue?: boolean; showBack?: boolean }) => (
    <div className="flex flex-wrap gap-2 border-t border-[var(--scorp-border)] pt-4">
      {opts?.showBack !== false && activeWizardStep !== "partner" ? (
        <button type="button" className="scorp-btn-secondary text-sm" onClick={goWizardBack}>
          {facadePortalB2b.wizardBack}
        </button>
      ) : null}
      {opts?.showContinue !== false && activeWizardStep !== "documents" ? (
        <button
          type="button"
          className="scorp-btn-primary text-sm"
          disabled={busy}
          onClick={() => void goWizardContinue()}
        >
          {facadePortalB2b.wizardContinue}
        </button>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-4">
      {agreement ? (
        <p className="text-xs uppercase tracking-wider text-[var(--scorp-gold)]">
          {STATUS_LABELS[status] ?? status}
        </p>
      ) : (
        <p className="text-sm text-[var(--scorp-muted)]">{facadePortalB2b.afterSaveHint}</p>
      )}
      {nextStepMessage && agreement && !counterpartyViewer ? (
        <B2bNextStepBanner message={nextStepMessage} onAction={handleNextStepAction} />
      ) : null}
      {counterpartyViewer && partnerUpdatingBanner ? (
        <p className="rounded border border-[var(--scorp-border)] bg-black/20 px-3 py-2 text-xs text-[var(--scorp-gold)]">
          {facadePortalB2b.counterpartyLiveUpdateBanner}
        </p>
      ) : null}
      {wizardNav}

      <button
        type="button"
        className="fixed bottom-20 right-4 z-40 min-h-[40px] rounded border border-[var(--scorp-gold)] bg-[color-mix(in_srgb,var(--portal-cyber-bg)_92%,transparent)] px-3 text-xs text-[var(--scorp-gold)] shadow-lg backdrop-blur-sm lg:hidden"
        onClick={() => {
          setActiveWizardStep("validate");
          window.setTimeout(() => {
            document.getElementById("b2b-validate")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }, 80);
        }}
      >
        Voir l&apos;aperçu
      </button>

      {status === "DRAFT" && id && !counterpartyViewer && counterpartyId && counterpartyId !== authorOrgId ? (
        <div className="portal-card space-y-2 p-4">
          <p className="text-sm text-white">
            {facadePortalB2b.shareWithCounterpartyButton} · {counterpartyName}
          </p>
          <p className="text-xs text-[var(--scorp-muted)]">{facadePortalB2b.shareWithCounterpartyLead}</p>
          {sharedAt ? (
            <p className="text-xs text-[var(--scorp-gold)]">
              {facadePortalB2b.shareWithCounterpartyDone}{" "}
              {new Date(sharedAt).toLocaleString("fr-FR")}
            </p>
          ) : (
            <button
              type="button"
              className="scorp-btn-primary text-sm"
              disabled={busy}
              onClick={() => void shareWithCounterparty()}
            >
              {facadePortalB2b.shareWithCounterpartyButton}
            </button>
          )}
        </div>
      ) : null}

      {!counterpartyViewer && (!agreement || status === "DRAFT") ? (
        <div className="flex flex-wrap gap-2">
          {B2B_QUICK_START_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="scorp-btn-secondary text-xs"
              disabled={busy}
              onClick={() => applyQuickStart(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
      ) : null}

      {id ? (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="scorp-btn-secondary text-sm"
            disabled={busy}
            onClick={() => void duplicateAgreement()}
          >
            {facadePortalB2b.duplicateButton}
          </button>
          {status === "ACTIVE" && !activeAmendMode ? (
            <button
              type="button"
              className="scorp-btn-primary text-sm"
              onClick={() => setActiveAmendMode(true)}
            >
              {facadePortalB2b.activeAmendEnable}
            </button>
          ) : null}
        </div>
      ) : null}

      {status === "ACTIVE" && activeAmendMode ? (
        <p className="text-xs text-[var(--scorp-gold)]/90">{facadePortalB2b.activeAmendBanner}</p>
      ) : null}

      <section
        className={`portal-card space-y-4 p-4 ${activeWizardStep === "partner" ? "" : "hidden"}`}
        aria-hidden={activeWizardStep !== "partner"}
      >
        <p className="text-sm text-white">{facadePortalB2b.partyALabel}</p>
        <p className="text-sm text-[var(--scorp-muted)]">{authorOrgName}</p>
        {partnerEditable ? (
          <B2bCounterpartyPicker
            value={counterpartyId}
            onChange={(id, org) => {
              setCounterpartyId(id);
              if (!id) {
                setCounterpartyLacksOwner(false);
                return;
              }
              if (org?.ownerUserId !== undefined) {
                setCounterpartyLacksOwner(!org.ownerUserId);
              } else {
                setCounterpartyLacksOwner(false);
              }
              if (payerOrgId !== authorOrgId && payerOrgId !== id) {
                setPayerOrgId(authorOrgId);
              }
              if (id && org && !partyBRepresentativeName.trim()) {
                void fetch(`/api/portal/employer-orgs/suggest?scope=registry&q=${encodeURIComponent(org.displayName)}`)
                  .then((r) => r.json())
                  .then((d) => {
                    const row = (
                      d.items as { id: string; representativeName?: string; ownerUserId?: string | null }[] | undefined
                    )?.find((x) => x.id === id);
                    if (row?.representativeName) setPartyBRepresentativeName(row.representativeName);
                    if (row && "ownerUserId" in row) setCounterpartyLacksOwner(!row.ownerUserId);
                  })
                  .catch(() => undefined);
              }
            }}
            authorOrgId={authorOrgId}
            sectors={sectors}
            initialPicked={
              initial?.counterpartyOrg && !reselectPartyB
                ? {
                    id: initial.counterpartyOrgId,
                    displayName: initial.counterpartyOrg.displayName,
                    legalName: initial.counterpartyOrg.legalName ?? "",
                  }
                : null
            }
          />
        ) : (
          <p className="text-sm text-[var(--scorp-muted)]">
            {agreement?.counterpartyOrg?.displayName ?? initial?.counterpartyOrg?.displayName ?? "—"}
          </p>
        )}
        <label className="block text-xs text-[var(--scorp-muted)]">
          {facadePortalB2b.partyBRepresentativeLabel}
          <input
            className="scorp-field mt-1 w-full text-sm"
            value={partyBRepresentativeName}
            onChange={(e) => setPartyBRepresentativeName(e.target.value)}
            disabled={!partnerEditable && !contentEditable}
          />
        </label>
        <p className="text-xs text-[var(--scorp-muted)]">{facadePortalB2b.payerDefaultHint}</p>
        {counterpartyLacksOwner ? (
          <p className="rounded border border-amber-900/40 bg-amber-950/30 p-2 text-xs text-amber-100">
            {facadePortalB2b.counterpartyNoOwnerWarning}
          </p>
        ) : null}
        <label className="block text-xs text-[var(--scorp-muted)]">
          Affaire liée (optionnel)
          <input
            className="scorp-field mt-1 w-full text-sm"
            placeholder="Rechercher numéro ou titre d'affaire"
            value={matterSearch}
            onChange={(e) => setMatterSearch(e.target.value)}
            disabled={!contentEditable}
          />
          {matterId ? (
            <span className="mt-1 block text-xs text-white">
              Liée ·{" "}
              <button type="button" className="scorp-link" onClick={() => setMatterId(null)}>
                Retirer
              </button>
            </span>
          ) : null}
          {matterOptions.length > 0 ? (
            <ul className="mt-1 max-h-32 overflow-y-auto rounded border border-white/10 text-xs">
              {matterOptions.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    className="w-full px-2 py-1.5 text-left hover:bg-white/5"
                    onClick={() => {
                      setMatterId(m.id);
                      setMatterSearch(m.label);
                      setMatterOptions([]);
                    }}
                  >
                    {m.label}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </label>
        <label className="block text-xs text-[var(--scorp-muted)]">
          Domaine d&apos;activité du contrat
          <span className="mt-1 block font-normal text-[var(--scorp-muted)]">{facadePortalB2b.sectorHint}</span>
          <select
            className="scorp-field mt-1 w-full text-sm"
            value={sectorId}
            onChange={(e) => setSectorId(e.target.value)}
            disabled={(!contentEditable && !partnerEditable) || sectors.length === 0}
          >
            {sectors.length === 0 ? (
              <option value="">Secteurs indisponibles</option>
            ) : null}
            {sectors.map((s) => (
              <option key={s.id} value={s.id}>
                {s.labelFr}
              </option>
            ))}
          </select>
        </label>
        {wizardNavFooter()}
      </section>

      <section
        className={`portal-card space-y-3 p-4 ${activeWizardStep === "content" ? "" : "hidden"}`}
        aria-hidden={activeWizardStep !== "content"}
      >
        <p className="text-sm text-white">Prestations retenues</p>
        <ul className="space-y-2 text-sm text-[var(--scorp-muted)]">
          {selected.map((line) => (
            <li key={line.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--scorp-border)] px-2 py-1">
              <span>
                <span className="mr-2 rounded bg-white/5 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-[var(--scorp-muted)]">
                  {lineOfferedByLabel(line)}
                </span>
                {formatB2bSelectedLineSummary(line)}
                {line.kind === "ad_hoc" || line.kind === "custom" ? (
                  <span className="ml-1 text-xs text-amber-200">(ponctuelle)</span>
                ) : null}
              </span>
              {contentEditable ? (
                <span className="flex gap-2">
                  {line.kind === "ad_hoc" && line.direction !== "b_to_a" ? (
                    <button type="button" className="text-xs text-[var(--scorp-gold)] underline" onClick={() => void saveAdHocAsOffering(line)}>
                      Enregistrer comme offre
                    </button>
                  ) : null}
                  <button type="button" className="text-xs underline" onClick={() => removeLine(line.id)}>
                    Retirer
                  </button>
                </span>
              ) : null}
            </li>
          ))}
        </ul>

        {contentEditable ? (
          <>
            <div className="border-t border-[var(--scorp-border)] pt-3">
              <p className="text-xs text-white">{facadePortalB2b.sectorOfferingsTitle}</p>
              <p className="text-xs text-[var(--scorp-muted)]">{facadePortalB2b.sectorOfferingsLead}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {sectorPresets.length === 0 ? (
                  <span className="text-xs text-[var(--scorp-muted)]">{facadePortalB2b.sectorPresetsEmptyCta}</span>
                ) : (
                  sectorPresets.map((p) => (
                    <button
                      key={p.grilleLineId}
                      type="button"
                      className="rounded border border-[var(--scorp-border)] px-2 py-1 text-xs"
                      onClick={() => addSectorLine(p)}
                    >
                      {p.label}
                      {p.defaultUnitPrice != null ? ` · ${p.defaultUnitPrice} USD` : ""}
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="border-t border-[var(--scorp-border)] pt-3">
              <p className="text-xs font-medium text-white">{facadePortalB2b.mesProduitsTitle} · {authorOrgName}</p>
              <p className="text-xs text-[var(--scorp-muted)]">{facadePortalB2b.mesProduitsLead}</p>
              <p className="mt-1 text-xs text-white">{facadePortalB2b.orgCatalogTitle}</p>
              <Link href={catalogManageHref} className="scorp-link text-xs">
                {facadePortalB2b.orgCatalogManageLink}
              </Link>
              <div className="mt-2 flex flex-wrap gap-2">
                {catalog.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    className="rounded border border-emerald-900/40 px-2 py-1 text-xs text-emerald-100"
                    onClick={() => addCatalogLine(o, "a_to_b")}
                  >
                    {formatOrgOfferingChipLabel(o)}
                  </button>
                ))}
                {catalog.length === 0 ? (
                  <p className="text-xs text-[var(--scorp-muted)]">
                    {facadePortalB2b.catalogEmptyCta}{" "}
                    <Link href={catalogManageHref} className="scorp-link">
                      {facadePortalB2b.orgCatalogManageLink}
                    </Link>
                  </p>
                ) : null}
              </div>
              <p className="mt-3 text-xs text-white">{facadePortalB2b.adHocFromAuthorTitle}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className="scorp-btn-secondary text-xs" onClick={() => addQuickAdvantageDiscount("a_to_b")}>
                  Remise 10 %
                </button>
                <button type="button" className="scorp-btn-secondary text-xs" onClick={addQuickPayment30Article}>
                  Paiement à 30 jours
                </button>
                <button type="button" className="scorp-btn-secondary text-xs" onClick={() => addQuickFreeServices("a_to_b")}>
                  Prestations offertes
                </button>
              </div>
              {renderAdHocRow("a_to_b")}
            </div>

            <div className="border-t border-[var(--scorp-border)] pt-3">
              <p className="text-xs font-medium text-white">
                {facadePortalB2b.counterpartyProductsTitle} · {counterpartyName}
              </p>
              <p className="text-xs text-[var(--scorp-muted)]">{facadePortalB2b.counterpartyProductsLead}</p>
              {!counterpartyId ? (
                <p className="mt-2 text-xs text-[var(--scorp-muted)]">Choisissez une contrepartie à l&apos;étape partenaire.</p>
              ) : !id ? (
                <p className="mt-2 text-xs text-[var(--scorp-muted)]">{facadePortalB2b.counterpartyCatalogNeedsDraft}</p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-2">
                  {counterpartyCatalog.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      className="rounded border border-sky-900/40 px-2 py-1 text-xs text-sky-100"
                      onClick={() => addCatalogLine(o, "b_to_a")}
                    >
                      {formatOrgOfferingChipLabel(o)}
                    </button>
                  ))}
                  {counterpartyCatalog.length === 0 ? (
                    <p className="text-xs text-[var(--scorp-muted)]">{facadePortalB2b.counterpartyCatalogEmpty}</p>
                  ) : null}
                </div>
              )}
              <p className="mt-3 text-xs text-white">{facadePortalB2b.adHocFromCounterpartyTitle}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className="scorp-btn-secondary text-xs" onClick={() => addQuickAdvantageDiscount("b_to_a")}>
                  Remise 10 %
                </button>
                <button type="button" className="scorp-btn-secondary text-xs" onClick={() => addQuickFreeServices("b_to_a")}>
                  Prestations offertes
                </button>
              </div>
              {renderAdHocRow("b_to_a")}
            </div>
          </>
        ) : null}

        <h2 className="border-t border-[var(--scorp-border)] pt-4 text-sm font-medium text-white">
          {facadePortalB2b.customArticlesTitle}
        </h2>
        {contentEditable ? (
          <div className="flex flex-wrap gap-2">
            {B2B_QUICK_CLAUSE_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                className="rounded border border-[var(--scorp-gold)]/35 px-2 py-1 text-[10px] uppercase tracking-wide text-[var(--scorp-gold)]"
                disabled={customArticles.some((a) => a.id === tpl.id)}
                onClick={() => setCustomArticles((prev) => mergeQuickClause(prev, tpl.id))}
              >
                + {tpl.title}
              </button>
            ))}
          </div>
        ) : null}
        {customArticles.map((a) => (
          <div key={a.id} className="rounded border border-white/10 p-2 text-xs">
            <strong>{a.title}</strong>
            <p className="mt-1 text-[var(--scorp-muted)]">{a.body}</p>
          </div>
        ))}
        {contentEditable ? (
          <div className="space-y-2">
            <input
              className="scorp-field w-full text-sm"
              placeholder="Titre article"
              value={articleDraft.title}
              onChange={(e) => setArticleDraft((d) => ({ ...d, title: e.target.value }))}
            />
            <textarea
              className="scorp-field min-h-[72px] w-full text-sm"
              placeholder="Ex. : Les factures liées aux prestations seront réglées sous quinze (15) jours ouvrés à réception, par virement sur le compte désigné par la partie créancière. En cas de retard, des intérêts au taux légal de l'État de San Andreas pourront être exigibles."
              value={articleDraft.body}
              onChange={(e) => setArticleDraft((d) => ({ ...d, body: e.target.value }))}
            />
            <button type="button" className="scorp-btn-secondary text-sm" onClick={addCustomArticle}>
              {facadePortalB2b.addCustomArticle}
            </button>
          </div>
        ) : null}

        <div className="grid gap-3 border-t border-[var(--scorp-border)] pt-4 sm:grid-cols-2">
          <label className="text-xs text-[var(--scorp-muted)]">
            Date d&apos;effet
            <input
              type="date"
              className="scorp-field mt-1 w-full text-sm"
              value={contractDate}
              onChange={(e) => setContractDate(e.target.value)}
              disabled={!contentEditable}
            />
          </label>
          <label className="text-xs text-[var(--scorp-muted)]">
            Durée (semaines)
            <input
              type="number"
              className="scorp-field mt-1 w-full text-sm"
              min={1}
              max={52}
              value={dureeSemaines}
              onChange={(e) => setDureeSemaines(Number(e.target.value))}
              disabled={!contentEditable}
            />
          </label>
          {!hasDiscountLines ? (
            <label className="text-xs text-[var(--scorp-muted)]">
              Remise globale (%)
              <span className="mt-1 block font-normal text-[var(--scorp-muted)]">
                S&apos;ajoute aux lignes « remise » ci-dessus.
              </span>
              <input
                type="number"
                className="scorp-field mt-1 w-full text-sm"
                value={remisePercent}
                onChange={(e) => setRemisePercent(Number(e.target.value))}
                disabled={!contentEditable}
              />
            </label>
          ) : null}
        </div>
        {wizardNavFooter()}
      </section>

      <section
        id="b2b-validate"
        className={`space-y-4 ${activeWizardStep === "validate" ? "" : "hidden"}`}
        aria-hidden={activeWizardStep !== "validate"}
      >
        {message ? <p className="text-sm text-[var(--scorp-muted)]">{message}</p> : null}

        {id ? (
          <B2bConventionPreviewPanel key={previewNonce} agreementId={id} />
        ) : (
          <p className="portal-card p-4 text-sm text-[var(--scorp-muted)]">{facadePortalB2b.afterSaveHint}</p>
        )}

        <div className="portal-card space-y-4 p-4">
          {useDefaultSignPath && canConclude ? (
            <>
              <label className="flex items-start gap-2 text-sm text-[var(--scorp-muted)]">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={coPresentAttested}
                  onChange={(e) => setCoPresentAttested(e.target.checked)}
                />
                {facadePortalB2b.coPresentAttestLabel}
              </label>
              <label className="block text-xs text-[var(--scorp-muted)]">
                Note (optionnel)
                <textarea
                  className="scorp-field mt-1 min-h-[56px] w-full text-sm"
                  value={coPresentNote}
                  onChange={(e) => setCoPresentNote(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="scorp-btn-primary text-sm"
                disabled={busy || !coPresentAttested}
                onClick={() => void concludeAndActivate()}
              >
                {facadePortalB2b.signBothPartiesButton}
              </button>
            </>
          ) : null}

          {(status === "DRAFT" || (status === "ACTIVE" && activeAmendMode)) && !useDefaultSignPath ? (
            <button type="button" className="scorp-btn-secondary text-sm" disabled={busy} onClick={() => void saveDraft()}>
              {status === "ACTIVE" ? facadePortalB2b.activeAmendSave : "Enregistrer brouillon"}
            </button>
          ) : null}

          {status === "DRAFT" && !useDefaultSignPath && canConclude ? (
            <p className="text-xs text-[var(--scorp-muted)]">
              Mode avancé sélectionné : utilisez les actions ci-dessous pour envoyer ou lancer la validation B.
            </p>
          ) : null}
        </div>

        {!counterpartyViewer ? (
        <details
          className="portal-card p-4"
          open={showAdvancedOptions}
          onToggle={(e) => setShowAdvancedOptions((e.target as HTMLDetailsElement).open)}
        >
          <summary className="cursor-pointer text-sm font-medium text-white">
            {facadePortalB2b.wizardAdvancedOptionsTitle}
          </summary>
          <div className="mt-4 space-y-4">
            <p className="text-xs text-[var(--scorp-muted)]">{facadePortalB2b.activationModeTitle}</p>
            <div className="space-y-3">
              {ACTIVATION_MODE_OPTIONS.map(({ mode, label, desc }) => (
                <label
                  key={mode}
                  className={`flex cursor-pointer gap-3 rounded border border-[var(--scorp-border)] p-3 text-sm ${modeLocked ? "opacity-80" : ""}`}
                >
                  <input
                    type="radio"
                    name="activationMode"
                    className="mt-1"
                    checked={effectiveMode === mode}
                    disabled={modeLocked}
                    onChange={() => {
                      setActivationMode(mode);
                      setCabinetVisaPolicy(visaPolicyForMode(mode));
                      if (mode !== "CO_PRESENT_ATTEST") setRequestScorpCert(false);
                    }}
                  />
                  <span>
                    <span className="text-white">{label}</span>
                    <span className="mt-1 block text-xs text-[var(--scorp-muted)]">{desc}</span>
                  </span>
                </label>
              ))}
            </div>
            {!modeLocked && effectiveMode === "ASYNC" ? (
              <label className="block text-xs text-[var(--scorp-muted)]">
                Visa cabinet
                <select
                  className="scorp-field mt-1 w-full text-sm"
                  value={cabinetVisaPolicy}
                  onChange={(e) => setCabinetVisaPolicy(e.target.value as typeof cabinetVisaPolicy)}
                >
                  <option value="REQUIRED_BEFORE_ACTIVE">{facadePortalB2b.cabinetVisaRequired}</option>
                  <option value="OPTIONAL_AFTER">{facadePortalB2b.cabinetVisaOptionalAfter}</option>
                </select>
              </label>
            ) : null}
            {!modeLocked && effectiveMode === "CO_PRESENT_ATTEST" ? (
              <label className="flex items-center gap-2 text-sm text-[var(--scorp-muted)]">
                <input
                  type="checkbox"
                  checked={requestScorpCert}
                  onChange={(e) => {
                    setRequestScorpCert(e.target.checked);
                    setCabinetVisaPolicy(e.target.checked ? "OPTIONAL_AFTER" : "NONE");
                  }}
                />
                {facadePortalB2b.requestScorpCertCheckbox}
              </label>
            ) : null}
            {partnerEditable && counterpartyId ? (
              <label className="block text-xs text-[var(--scorp-muted)]">
                {facadePortalB2b.payerAdvancedLabel}
                <span className="mt-1 block font-normal">{facadePortalB2b.payerHint}</span>
                <select
                  className="scorp-field mt-1 w-full text-sm"
                  value={payerOrgId}
                  onChange={(e) => setPayerOrgId(e.target.value)}
                >
                  {payerOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            {partnerEditable && counterpartyId ? (
              <div className="space-fib-3">
                <p className="text-xs text-[var(--scorp-muted)]">{facadePortalB2b.b2bIbanHint}</p>
                <label className="block text-xs text-[var(--scorp-muted)]">
                  IBAN partie A (LS)
                  <input
                    className="scorp-field mt-1 w-full font-mono text-sm"
                    placeholder="LS76 9659 9043"
                    value={partyAIban}
                    onChange={(e) => setPartyAIban(e.target.value)}
                  />
                </label>
                <label className="block text-xs text-[var(--scorp-muted)]">
                  IBAN partie B (LS)
                  <input
                    className="scorp-field mt-1 w-full font-mono text-sm"
                    placeholder="LS76 9659 9043"
                    value={partyBIban}
                    onChange={(e) => setPartyBIban(e.target.value)}
                  />
                </label>
              </div>
            ) : null}
          </div>
        </details>
        ) : null}

        {agreement?.status === "PENDING_COUNTERPARTY" ? (
          <div className="portal-card border border-[var(--scorp-gold)]/30 p-4 text-sm text-[var(--scorp-text)]">
            {facadePortalB2b.pendingCounterpartyHighlight}
          </div>
        ) : null}

        {id && agreement && (!useDefaultSignPath || status !== "DRAFT") ? (
          <B2bActivationPanel
            agreementId={id}
            status={agreement.status}
            activationMode={agreement.activationMode ?? activationMode ?? "CO_PRESENT_ATTEST"}
            cabinetVisaPolicy={agreement.cabinetVisaPolicy ?? cabinetVisaPolicy}
            cabinetVisaStatus={agreement.cabinetVisaStatus ?? "NOT_REQUESTED"}
            busy={busy}
            coPresentNote={coPresentNote}
            coPresentAttested={coPresentAttested}
            onCoPresentNote={setCoPresentNote}
            onCoPresentAttested={setCoPresentAttested}
            onActivate={(path, body) => void transition(path, body)}
          />
        ) : null}

        {id && agreement && (agreement.activationMode === "ASYNC" || agreement.status === "PENDING_COUNTERPARTY") ? (
          <>
            {agreement.status === "PENDING_COUNTERPARTY" ? (
              <p className="text-xs text-[var(--scorp-muted)]">{facadePortalB2b.invitePendingHint}</p>
            ) : null}
            <B2bInvitePanel
              agreementId={id}
              counterpartyOrgId={agreement.counterpartyOrgId}
              authorOrgId={agreement.authorOrgId}
              status={agreement.status}
            />
          </>
        ) : null}

        {status === "PENDING_COUNTERPARTY" && agreement?.activationMode === "ASYNC" ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="scorp-btn-primary text-sm"
              disabled={busy}
              onClick={() => void transition("accept")}
            >
              Accepter (contrepartie)
            </button>
            <button
              type="button"
              className="scorp-btn-secondary text-sm"
              disabled={busy}
              onClick={() => void transition("reject")}
            >
              Refuser
            </button>
          </div>
        ) : null}

        {wizardNavFooter({ showContinue: false })}
      </section>

      <section
        className={`${activeWizardStep === "documents" ? "" : "hidden"}`}
        aria-hidden={activeWizardStep !== "documents"}
      >
        {id && agreement ? (
          <B2bDeliverablesPanel
            agreementId={id}
            status={agreement.status}
            sheetPageCount={agreement.sheetPageCount}
            printerUrl={agreement.printerUrl}
            showHtmlPreview={showStaffPreview}
          />
        ) : (
          <p className="portal-card p-4 text-sm text-[var(--scorp-muted)]">{facadePortalB2b.deliverablesNeedActive}</p>
        )}
        {wizardNavFooter({ showContinue: false })}
      </section>
    </div>
  );
}