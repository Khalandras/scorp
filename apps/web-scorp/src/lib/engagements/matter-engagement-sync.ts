const MATTER_TITLE_MAX = 120;

export type MatterRefSource = {
  number: string;
  title: string;
};

export function buildMatterRefLabel(matter: MatterRefSource): string {
  const title =
    matter.title.length > MATTER_TITLE_MAX
      ? `${matter.title.slice(0, MATTER_TITLE_MAX).trim()}…`
      : matter.title.trim();
  return `${matter.number.trim()} · ${title}`;
}

export function applyMatterToEngagementParams(
  params: Record<string, unknown>,
  matter: MatterRefSource,
): Record<string, unknown> {
  const modules =
    params.modules && typeof params.modules === "object" && !Array.isArray(params.modules)
      ? { ...(params.modules as Record<string, boolean>) }
      : {};
  if (modules.evidenceBinder !== false) {
    modules.evidenceBinder = true;
  }
  return {
    ...params,
    matterRef: buildMatterRefLabel(matter),
    modules,
  };
}