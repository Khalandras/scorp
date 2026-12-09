export type HonorairesContactPreset = {
  profile: string;
  weekly?: number;
  mission?: number;
  actes?: string[];
  note?: string;
};

export function buildHonorairesContactHref(preset: HonorairesContactPreset): string {
  const p = new URLSearchParams();
  p.set("preset", "honoraires");
  p.set("profile", preset.profile);
  if (preset.weekly != null) p.set("weekly", String(preset.weekly));
  if (preset.mission != null) p.set("mission", String(preset.mission));
  if (preset.actes?.length) p.set("actes", preset.actes.join(","));
  if (preset.note) p.set("note", preset.note.slice(0, 200));
  return `/contact?${p.toString()}`;
}