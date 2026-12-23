"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SentenceChargeRow } from "@/components/portal/sentence/SentenceChargeRow";
import { SentenceDiscordExport } from "@/components/portal/sentence/SentenceDiscordExport";
import { SentenceInfractionSearch } from "@/components/portal/sentence/SentenceInfractionSearch";
import { SentenceRetainedSummary } from "@/components/portal/sentence/SentenceRetainedSummary";
import { SentenceScenarioBar } from "@/components/portal/sentence/SentenceScenarioBar";
import { SentenceSheetExport } from "@/components/portal/sentence/SentenceSheetExport";
import {
  DEFAULT_SCENARIOS,
  linesForScenario,
  newClientLineId,
  type ScenarioId,
  type ScenarioState,
  type WorkspaceLine,
} from "@/components/portal/sentence/sentence-workspace-types";
import type { SentenceComputeResult, SentenceTierId, SevenAggravant } from "@/lib/legal/seven-sentence/types";
import { sentenceGlobalLawyerLabel, sentenceToolDisclaimer } from "@/content/facade-sentence";
import { SEVEN_CODES_SHEET_LINK_LABEL, SEVEN_CODES_SPREADSHEET_URL } from "@/content/seven-legal";

type LineMeta = {
  aggravants: SevenAggravant[];
};

export function SentenceCalculatorWorkspace({
  matterId,
  corpusVersion,
  legalCorpusKey,
  embedded = false,
  initialInfractionId,
}: {
  matterId?: string;
  corpusVersion: string;
  legalCorpusKey: string;
  embedded?: boolean;
  initialInfractionId?: string;
}) {
  const corpusQuery = useMemo(() => {
    const p = new URLSearchParams();
    p.set("corpus", legalCorpusKey);
    if (matterId) p.set("matterId", matterId);
    return p.toString();
  }, [legalCorpusKey, matterId]);
  const [lines, setLines] = useState<WorkspaceLine[]>([]);
  const [globalLawyer, setGlobalLawyer] = useState(false);
  const [scenarios, setScenarios] = useState<ScenarioState[]>(DEFAULT_SCENARIOS);
  const [focusedScenario, setFocusedScenario] = useState<ScenarioId>("A");
  const [resultA, setResultA] = useState<SentenceComputeResult | null>(null);
  const [resultB, setResultB] = useState<SentenceComputeResult | null>(null);
  const [lineMeta, setLineMeta] = useState<Record<string, LineMeta>>({});
  const [saveState, setSaveState] = useState<"idle" | "saving" | "ok" | "err">("idle");
  const computeRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialInfractionLoaded = useRef(false);

  const activeScenario = scenarios.find((s) => s.id === focusedScenario) ?? scenarios[0]!;
  const result = focusedScenario === "A" ? resultA : resultB;

  const fetchCompute = async (payload: ReturnType<typeof linesForScenario>) => {
    const res = await fetch(`/api/portal/sentence/compute?${corpusQuery}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lines: payload, globalLawyer }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result: SentenceComputeResult };
    return data.result;
  };

  const runCompute = useCallback(async () => {
    if (lines.length === 0) {
      setResultA(null);
      setResultB(null);
      setLineMeta({});
      return;
    }
    const scenA = scenarios.find((s) => s.id === "A")!;
    const scenB = scenarios.find((s) => s.id === "B")!;
    const [a, b] = await Promise.all([
      fetchCompute(linesForScenario(lines, scenA)),
      fetchCompute(linesForScenario(lines, scenB)),
    ]);
    setResultA(a);
    setResultB(b);
    if (a) {
      setLineMeta((prev) => {
        const meta: Record<string, LineMeta> = {};
        for (const lr of a.lines) {
          meta[lr.clientLineId] = {
            aggravants: prev[lr.clientLineId]?.aggravants ?? [],
          };
        }
        return meta;
      });
    }
  }, [lines, globalLawyer, scenarios]);

  useEffect(() => {
    if (computeRef.current) clearTimeout(computeRef.current);
    computeRef.current = setTimeout(() => {
      void runCompute();
    }, 200);
    return () => {
      if (computeRef.current) clearTimeout(computeRef.current);
    };
  }, [runCompute]);

  useEffect(() => {
    if (!matterId) return;
    const key = `matter:${matterId}:sentence-import`;
    const raw = sessionStorage.getItem(key);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as { matterId?: string; chargeIds?: string[] };
      if (parsed.matterId !== matterId) return;
      sessionStorage.removeItem(key);
      void (async () => {
        const res = await fetch(`/api/portal/matters/${matterId}/charges`);
        if (!res.ok) return;
        const data = (await res.json()) as {
          charges: {
            id: string;
            infractionId: string;
            infractionCode: string | null;
            label: string;
            category: string | null;
            qty: number;
          }[];
        };
        const ids = parsed.chargeIds?.length ? new Set(parsed.chargeIds) : null;
        const rows = data.charges.filter((c) => !ids || ids.has(c.id));
        if (rows.length === 0) return;
        const nextLines: WorkspaceLine[] = rows.map((c) => ({
          clientLineId: c.id,
          infractionId: c.infractionId,
          article: c.infractionCode ?? "",
          label: c.label,
          category: c.category ?? "",
          qty: c.qty,
          aggravantIds: [],
          attempt: false,
          complicity: false,
          lawyerPresent: false,
          selectedTier: "nominal",
        }));
        setLines(nextLines);
        setScenarios((prev) =>
          prev.map((s) => ({
            ...s,
            lineTiers: Object.fromEntries(nextLines.map((l) => [l.clientLineId, "nominal" as const])),
          })),
        );
      })();
    } catch {
      sessionStorage.removeItem(key);
    }
  }, [matterId]);

  const pushToChargeMatrix = async () => {
    if (!matterId || lines.length === 0) return;
    setSaveState("saving");
    try {
      for (const line of lines) {
        await fetch(`/api/portal/matters/${matterId}/charges`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: line.clientLineId,
            retained: true,
            qty: line.qty,
          }),
        });
      }
      setSaveState("ok");
      setTimeout(() => setSaveState("idle"), 3000);
    } catch {
      setSaveState("err");
    }
  };

  const setLineTier = (lineId: string, tier: SentenceTierId) => {
    setScenarios((prev) =>
      prev.map((s) =>
        s.id === focusedScenario
          ? { ...s, lineTiers: { ...s.lineTiers, [lineId]: tier } }
          : s,
      ),
    );
  };

  const tierForLine = (lineId: string): SentenceTierId =>
    activeScenario.lineTiers[lineId] ?? "nominal";

  const lineResultMap = useMemo(() => {
    const m = new Map<string, SentenceComputeResult["lines"][0]>();
    result?.lines.forEach((l) => m.set(l.clientLineId, l));
    return m;
  }, [result]);

  const addInfraction = async (infractionId: string) => {
    const res = await fetch(
      `/api/portal/sentence/infractions/${encodeURIComponent(infractionId)}?${corpusQuery}`,
    );
    if (!res.ok) return;
    const data = (await res.json()) as {
      infraction: {
        id: string;
        article: string;
        label: string;
        category: string;
        aggravants: SevenAggravant[];
      };
    };
    const inf = data.infraction;
    const clientLineId = newClientLineId();
    setLines((prev) => [
      ...prev,
      {
        clientLineId,
        infractionId: inf.id,
        article: inf.article,
        label: inf.label,
        category: inf.category,
        qty: 1,
        aggravantIds: [],
        attempt: false,
        complicity: false,
        lawyerPresent: false,
        selectedTier: "nominal",
      },
    ]);
    setScenarios((prev) =>
      prev.map((s) => ({
        ...s,
        lineTiers: { ...s.lineTiers, [clientLineId]: "nominal" },
      })),
    );
    setLineMeta((prev) => ({
      ...prev,
      [clientLineId]: { aggravants: inf.aggravants },
    }));
  };

  useEffect(() => {
    if (!initialInfractionId || initialInfractionLoaded.current) return;
    initialInfractionLoaded.current = true;
    void addInfraction(initialInfractionId);
  }, [initialInfractionId]);

  const removeLine = (clientLineId: string) => {
    setLines((prev) => prev.filter((l) => l.clientLineId !== clientLineId));
    setScenarios((prev) =>
      prev.map((s) => {
        const next = { ...s.lineTiers };
        delete next[clientLineId];
        return { ...s, lineTiers: next };
      }),
    );
  };

  const flagsSummary = useMemo(() => {
    if (!result) return null;
    const parts: string[] = [];
    if (result.flags.judgeRequired) parts.push("Juge requis (indicatif)");
    if (result.flags.prosecutorConsultation) parts.push("Procureur / CS possibles");
    if (result.specials.length) parts.push(result.specials.join(" · "));
    return parts;
  }, [result]);

  const saveToMatter = async () => {
    if (!matterId || !result || lines.length === 0) return;
    setSaveState("saving");
    try {
      const scenA = scenarios.find((s) => s.id === "A")!;
      const res = await fetch(`/api/portal/sentence/simulations?${corpusQuery}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          matterId,
          lines: linesForScenario(lines, scenA),
          globalLawyer,
          scenarios: {
            A: scenA.lineTiers,
            B: scenarios.find((s) => s.id === "B")?.lineTiers ?? {},
          },
          focusedScenario: "A",
          generateSheet: true,
        }),
      });
      setSaveState(res.ok ? "ok" : "err");
      if (res.ok) setTimeout(() => setSaveState("idle"), 3000);
    } catch {
      setSaveState("err");
    }
  };

  return (
    <div className={embedded ? "space-y-4" : "lg:grid lg:grid-cols-[1fr_minmax(280px,360px)] lg:gap-4"}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--scorp-muted)]">
          <span>Corpus {corpusVersion}</span>
          <a href={SEVEN_CODES_SPREADSHEET_URL} className="scorp-link" target="_blank" rel="noreferrer">
            {SEVEN_CODES_SHEET_LINK_LABEL}
          </a>
        </div>
        <SentenceInfractionSearch onPick={addInfraction} corpusQuery={corpusQuery} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={globalLawyer} onChange={(e) => setGlobalLawyer(e.target.checked)} />
          {sentenceGlobalLawyerLabel}
        </label>
        <div className="space-y-3">
          {lines.length === 0 ? (
            <p className="text-sm text-[var(--scorp-muted)]">Aucun chef. Recherchez une infraction ci-dessus.</p>
          ) : (
            lines.map((line) => (
              <SentenceChargeRow
                key={line.clientLineId}
                line={line}
                aggravants={lineMeta[line.clientLineId]?.aggravants ?? []}
                lineResult={lineResultMap.get(line.clientLineId)}
                selectedTier={tierForLine(line.clientLineId)}
                onTierChange={(tier) => setLineTier(line.clientLineId, tier)}
                onChange={(next) => setLines((prev) => prev.map((l) => (l.clientLineId === next.clientLineId ? next : l)))}
                onRemove={() => removeLine(line.clientLineId)}
              />
            ))
          )}
        </div>
      </div>

      <div className="mt-4 space-y-4 lg:mt-0">
        <SentenceScenarioBar
          scenarios={scenarios}
          focused={focusedScenario}
          resultA={resultA}
          resultB={resultB}
          onFocus={setFocusedScenario}
        />
        <SentenceRetainedSummary result={result} globalLawyer={globalLawyer} />
        {flagsSummary && flagsSummary.length > 0 ? (
          <p className="text-xs text-amber-200/90">{flagsSummary.join(" · ")}</p>
        ) : null}
        <p className="text-xs text-[var(--scorp-muted)]">
          {result?.disclaimer ?? sentenceToolDisclaimer}
        </p>
        <SentenceDiscordExport result={result} />
        <SentenceSheetExport
          matterId={matterId}
          legalCorpusKey={legalCorpusKey}
          lines={linesForScenario(lines, activeScenario)}
          globalLawyer={globalLawyer}
          scenarioId={focusedScenario}
          result={result}
          disabled={!result || lines.length === 0}
        />
        {matterId ? (
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={lines.length === 0 || saveState === "saving"}
              className="rounded border border-white/20 px-4 py-2 text-sm text-white disabled:opacity-50"
              onClick={() => void pushToChargeMatrix()}
            >
              Pousser vers la matrice
            </button>
            <button
              type="button"
              disabled={!result || saveState === "saving"}
              className="rounded bg-[var(--scorp-gold)] px-4 py-2 text-sm text-black disabled:opacity-50"
              onClick={() => void saveToMatter()}
            >
              Enregistrer sur le dossier
            </button>
            {saveState === "ok" ? <span className="text-xs text-green-400">Enregistré</span> : null}
            {saveState === "err" ? <span className="text-xs text-red-300">Échec</span> : null}
          </div>
        ) : (
          <p className="text-xs text-[var(--scorp-muted)]">
            <Link href="/portal/matters" className="scorp-link">
              Ouvrir un dossier
            </Link>{" "}
            pour enregistrer une simulation.
          </p>
        )}
      </div>
    </div>
  );
}