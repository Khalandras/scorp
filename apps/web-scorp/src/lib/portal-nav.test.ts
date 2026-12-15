import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildCommandPaletteTools, buildPortalNav } from "@/lib/portal-nav";
import { facadePortalNav } from "@/content/facade";
import { SiteRole } from "@khalandras/db-scorp";

const base = {
  ledgerAccess: false,
  khandralasModerator: false,
};

describe("buildPortalNav", () => {
  it("client lambda : Mon affaire, pas hub employeur ni Conventions B2B", () => {
    const items = buildPortalNav(
      { ...base, siteRole: SiteRole.CLIENT },
      { employerPortalAccess: false },
    );
    const labels = items.map((i) => i.label);
    assert.ok(labels.includes(facadePortalNav.mattersClient));
    assert.ok(labels.includes(facadePortalNav.inboxClient));
    assert.ok(labels.includes(facadePortalNav.code));
    assert.ok(!labels.includes(facadePortalNav.structureHub));
    assert.ok(!labels.includes(facadePortalNav.structureHubStaff));
    assert.ok(!labels.some((l) => l.includes("Conventions B2B")));
  });

  it("patron : Mon affaire + Entreprise & partenariats, pas Conventions B2B en nav", () => {
    const items = buildPortalNav(
      { ...base, siteRole: SiteRole.CLIENT },
      { employerPortalAccess: true },
    );
    const labels = items.map((i) => i.label);
    assert.ok(labels.includes(facadePortalNav.mattersClient));
    assert.ok(labels.includes(facadePortalNav.structureHub));
    assert.ok(!labels.includes(facadePortalNav.structureHubStaff));
    assert.ok(!labels.some((l) => l.includes("Conventions B2B")));
    assert.ok(
      items.some(
        (i) => i.href === "/portal/tools/contracts" && i.label === facadePortalNav.structureHub,
      ),
    );
  });

  it("staff MANAGER : Affaires + Mandats clients, pas Conventions B2B dans la nav", () => {
    const items = buildPortalNav(
      { ...base, siteRole: SiteRole.MANAGER },
      { employerPortalAccess: true },
    );
    const labels = items.map((i) => i.label);
    assert.ok(labels.includes(facadePortalNav.mattersStaff));
    assert.ok(labels.includes(facadePortalNav.structureHubStaff));
    assert.ok(labels.includes("Atelier d'actes"));
    assert.ok(!labels.some((l) => l.includes("Conventions B2B")));
  });
});

describe("buildCommandPaletteTools", () => {
  it("client patron : palette sans entrée Conventions B2B séparée", () => {
    const tools = buildCommandPaletteTools(
      { ...base, siteRole: SiteRole.CLIENT },
      { employerPortalAccess: true },
    );
    const labels = tools.map((t) => t.label);
    assert.ok(labels.includes(facadePortalNav.structureHub));
    assert.ok(!tools.some((t) => t.href === "/portal/conventions"));
  });

  it("staff avec accès employeur : palette inclut lien conventions", () => {
    const tools = buildCommandPaletteTools(
      { ...base, siteRole: SiteRole.MANAGER },
      { employerPortalAccess: true },
    );
    assert.ok(tools.some((t) => t.href === "/portal/conventions"));
  });
});