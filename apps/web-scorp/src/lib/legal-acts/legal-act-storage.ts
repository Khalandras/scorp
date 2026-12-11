export function procedureActPageStorageKey(actId: string, revisionNumber: number, page: number): string {
  return `legal-acts/${actId}/rev-${revisionNumber}/page-${page}.jpg`;
}

export function parseJpegStorageKeys(json: unknown): string[] {
  if (!Array.isArray(json)) return [];
  return json.filter((x): x is string => typeof x === "string");
}