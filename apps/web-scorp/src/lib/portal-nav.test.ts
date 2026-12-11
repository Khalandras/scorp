import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildPortalNav } from "@/lib/portal-nav";
import { SiteRole } from "@khalandras/db-scorp";

const base = {
  ledgerAccess: false,
  khandralasModerator: false,
};

describe("buildPortalNav", () => {
  it("client lambda : Mon dossier, pas Mandats clients", () => {
    const items = buildPortalNav({ ...base, siteRole: SiteRole.CLIENT }, { employerPortalAccess: false });
    const labels = items.map((i) => i.label);
    assert.ok(labels.includes("Mon dossier"));
    assert.ok(!labels.includes("Mandats clients"));
    assert.ok(!labels.includes("Conventions cabinet"));
  });

  it("patron : Mon dossier + Mandats clients", () => {
    const items = buildPortalNav({ ...base, siteRole: SiteRole.CLIENT }, { employerPortalAccess: true });
    const labels = items.map((i) => i.label);
    assert.ok(labels.includes("Mandats clients"));
    assert.ok(!labels.includes("Conventions cabinet"));
  });

  it("staff MANAGER : Affaires + Mandats clients, pas atelier conventions dans la nav", () => {
    const items = buildPortalNav(
      { ...base, siteRole: SiteRole.MANAGER },
      { employerPortalAccess: true },
    );
    const labels = items.map((i) => i.label);
    assert.ok(labels.includes("Affaires"));
    assert.ok(labels.includes("Mandats clients"));
    assert.ok(labels.includes("Atelier d'actes"));
    assert.ok(!labels.includes("Conventions cabinet"));
  });
});