"use client";

const FALLBACK = {
  gold: "#c9a227",
  bg: "#08090b",
  cold: "#5c6370",
  muted: "#9a958c",
};

function readCssVar(name: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

export type ScorpThreeColors = {
  gold: string;
  bg: string;
  cold: string;
  muted: string;
};

export function readScorpThreeColors(): ScorpThreeColors {
  return {
    gold: readCssVar("--scorp-gold", FALLBACK.gold),
    bg: readCssVar("--scorp-bg", FALLBACK.bg),
    cold: readCssVar("--scorp-signal-cold", FALLBACK.cold),
    muted: readCssVar("--scorp-muted", FALLBACK.muted),
  };
}