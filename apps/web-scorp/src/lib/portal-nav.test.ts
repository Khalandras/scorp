import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildCommandPaletteTools,
  buildPortalNav,
  buildPortalNavSections,
} from "@/lib/portal-nav";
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

  it("patron : Mon affaire + Entreprise & partenariats + Conventions B2B", () => {
    const items = buildPortalNav(
      { ...base, siteRole: SiteRole.CLIENT },
      { employerPortalAccess: true },
    );
    const labels = items.map((i) => i.label);
    assert.ok(labels.includes(facadePortalNav.mattersClient));
    assert.ok(labels.includes(facadePortalNav.structureHub));
    assert.ok(labels.includes("Conventions B2B"));
    assert.ok(
      items.some(
        (i) => i.href === "/portal/tools/contracts" && i.label === facadePortalNav.structureHub,
      ),
    );
  });

  it("staff MANAGER : Clients, engagements et Conventions B2B", () => {
    const items = buildPortalNav(
      { ...base, siteRole: SiteRole.MANAGER },
      { employerPortalAccess: true },
    );
    const labels = items.map((i) => i.label);
    const hrefs = items.map((i) => i.href);
    assert.ok(labels.includes(facadePortalNav.mattersStaff));
    assert.ok(labels.includes(facadePortalNav.structureHubStaff));
    assert.ok(labels.includes("Atelier d'actes"));
    assert.ok(labels.includes("Clients"));
    assert.ok(hrefs.includes("/portal/tools/engagements"));
    assert.equal(
      items.find((i) => i.label === "Atelier d'actes")?.href,
      "/portal/tools/legal-acts",
    );
    assert.ok(labels.includes("Conventions B2B"));
  });

  it("MANAGER modérateur : quatre sections non vides", () => {
    const sections = buildPortalNavSections(
      { ...base, siteRole: SiteRole.MANAGER, khandralasModerator: true },
      { employerPortalAccess: true },
    );
    assert.equal(sections.length, 4);
    for (const s of sections) {
      assert.ok(s.items.length > 0, `section ${s.id} vide`);
      assert.ok(s.label.length > 0);
    }
    assert.ok(sections.some((s) => s.label === "Administration"));
  });
});

describe("buildCommandPaletteTools", () => {
  it("client patron : palette avec une seule entrée Conventions B2B", () => {
    const tools = buildCommandPaletteTools(
      { ...base, siteRole: SiteRole.CLIENT },
      { employerPortalAccess: true },
    );
    const labels = tools.map((t) => t.label);
    assert.ok(labels.includes(facadePortalNav.structureHub));
    assert.equal(tools.filter((t) => t.href === "/portal/conventions").length, 1);
  });

  it("staff avec accès employeur : palette avec une seule entrée conventions", () => {
    const tools = buildCommandPaletteTools(
      { ...base, siteRole: SiteRole.MANAGER },
      { employerPortalAccess: true },
    );
    assert.equal(tools.filter((t) => t.href === "/portal/conventions").length, 1);
  });
});