import type { SentenceLineInput, SentenceTierId } from "@/lib/legal/seven-sentence/types";

export type WorkspaceLine = SentenceLineInput & {
  article: string;
  label: string;
  category: string;
};

export type ScenarioId = "A" | "B";

export type ScenarioState = {
  id: ScenarioId;
  lineTiers: Record<string, SentenceTierId>;
};

export function newClientLineId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `line-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function stripWorkspaceLine(line: WorkspaceLine): SentenceLineInput {
  const { article: _a, label: _l, category: _c, ...rest } = line;
  return rest;
}

export function linesForScenario(
  lines: WorkspaceLine[],
  scenario: ScenarioState,
): SentenceLineInput[] {
  return lines.map((l) => ({
    ...stripWorkspaceLine(l),
    selectedTier: scenario.lineTiers[l.clientLineId] ?? l.selectedTier ?? "nominal",
  }));
}

export const DEFAULT_SCENARIOS: ScenarioState[] = [
  { id: "A", lineTiers: {} },
  { id: "B", lineTiers: {} },
];