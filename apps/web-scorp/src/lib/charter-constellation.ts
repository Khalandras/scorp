import { facadeCharter } from "@/content/facade";

export type LinkPoint = { x: number; y: number };

export type LinkGeometry = {
  hub: LinkPoint;
  tokens: LinkPoint[];
};

export const SCORP_CHARTER_ANGLES = [270, 30, 150] as const;

export const SCORP_CHARTER_SKY_LAYOUT = {
  cx: 50,
  cy: 50,
  rx: 38,
  ry: 38,
} as const;

const PILLAR_IDS = ["confidentialite", "rigueur", "exigence"] as const;

export type CharterPillarId = (typeof PILLAR_IDS)[number];

export type CharterPillar = {
  id: CharterPillarId;
  n: string;
  title: string;
  text: string;
};

export const charterPillars: CharterPillar[] = facadeCharter.map((item, index) => ({
  id: PILLAR_IDS[index]!,
  n: item.n,
  title: item.title,
  text: item.text,
}));

export function charterNodePosition(deg: number) {
  const { cx, cy, rx, ry } = SCORP_CHARTER_SKY_LAYOUT;
  const rad = (deg * Math.PI) / 180;
  return {
    left: `${cx + rx * Math.cos(rad)}%`,
    top: `${cy + ry * Math.sin(rad)}%`,
  };
}

export const SCORP_CHARTER_DEFAULT_HUB: LinkPoint = { x: 50, y: 50 };
