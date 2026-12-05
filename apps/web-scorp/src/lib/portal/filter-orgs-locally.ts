export type OrgFilterRow = {
  id: string;
  displayName: string;
  legalName: string;
};

export function filterEmployerOrgs<T extends OrgFilterRow>(orgs: T[], needle: string): T[] {
  const q = needle.trim().toLowerCase();
  if (!q) return orgs;
  return orgs.filter(
    (o) => o.displayName.toLowerCase().includes(q) || o.legalName.toLowerCase().includes(q),
  );
}