/** Breakpoints portail / admin tablette (CSS px). */
export const SCORP_TABLET_BP = {
  min: 768,
  narrowMax: 900,
  contentMax: 1024,
  layoutMax: 1180,
  cefWideMax: 1320,
} as const;

export function scorpTabletLayoutMq(): string {
  return `(min-width: ${SCORP_TABLET_BP.min}px) and (max-width: ${SCORP_TABLET_BP.layoutMax}px)`;
}

export function scorpTabletNarrowMq(): string {
  return `(min-width: ${SCORP_TABLET_BP.min}px) and (max-width: ${SCORP_TABLET_BP.narrowMax}px)`;
}