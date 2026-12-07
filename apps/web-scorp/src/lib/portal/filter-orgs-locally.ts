import { haystackIncludes } from "@/lib/portal/search-normalize";

export type OrgFilterRow = {
  id: string;
  displayName: string;
  legalName: string;
  representativeName?: string | null;
};

export function filterEmployerOrgs<T extends OrgFilterRow>(orgs: T[], needle: string): T[] {
  if (!needle.trim()) return orgs;
  return orgs.filter((o) =>
    haystackIncludes(
      [o.displayName, o.legalName, o.representativeName ?? ""].join(" "),
      needle,
    ),
  );
}