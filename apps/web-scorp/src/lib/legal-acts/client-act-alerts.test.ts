import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SiteRole } from "@khalandras/db-scorp";
import { CLIENT_ACTS_HREF, LEGAL_ACTS_HREF, clientActAlertTitle } from "@/lib/legal-acts/client-act-alerts";
import { buildPortalNavSections } from "@/lib/portal-nav";
import { applyNavBadges } from "@/lib/portal/portal-nav-badges";

const badges = { [CLIENT_ACTS_HREF]: 2, [LEGAL_ACTS_HREF]: 3 };

function badged(siteRole: SiteRole, values: Record<string, number>) {
  const sections = buildPortalNavSections({ siteRole, ledgerAccess: false, khandralasModerator: false });
  return applyNavBadges(sections, values)
    .flatMap((s) => s.items)
    .filter((i) => i.badge)
    .map((i) => [i.href, i.badge]);
}

describe("alertes des actes client", () => {
  it("la pastille se pose sur l'entrée de menu de chaque profil", () => {
    assert.deepEqual(badged(SiteRole.CLIENT, badges), [[CLIENT_ACTS_HREF, 2]]);
    assert.deepEqual(badged(SiteRole.ASSISTANT, badges), [[LEGAL_ACTS_HREF, 3]]);
  });

  it("aucune pastille à zéro", () => {
    assert.deepEqual(badged(SiteRole.CLIENT, { [CLIENT_ACTS_HREF]: 0 }), []);
  });

  it("le libellé distingue le renvoi de la validation", () => {
    assert.match(clientActAlertTitle("returned", "declaration_client"), /^À corriger : ./);
    assert.match(clientActAlertTitle("published", "declaration_client"), /^Validé par le cabinet : ./);
  });
});
