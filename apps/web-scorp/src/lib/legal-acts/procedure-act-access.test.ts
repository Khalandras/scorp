import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SiteRole } from "@khalandras/db-scorp";
import { canAccessProcedureAct, requireStaffForLegalActs } from "@/lib/legal-acts/procedure-act-access";
import { buildProcedureActListWhere } from "@/lib/legal-acts/procedure-act-list-where";

const user = (id: string, siteRole: SiteRole) => ({
  id,
  siteRole,
  isCeo: false,
  khandralasModerator: false,
});
const avocat = user("avocat", SiteRole.ASSISTANT);
const direction = user("direction", SiteRole.MANAGER);
const client = user("client", SiteRole.CLIENT);
const horsDossier = (createdByUserId: string) => ({ matterId: null, createdByUserId });

describe("droits sur les actes hors dossier", () => {
  it("un avocat accède à son acte sans dossier ni client", async () => {
    assert.equal(await canAccessProcedureAct(avocat, horsDossier("avocat")), true);
  });

  it("un avocat n'accède pas à l'acte hors dossier d'un confrère", async () => {
    assert.equal(await canAccessProcedureAct(avocat, horsDossier("confrere")), false);
  });

  it("la direction accède à tous les actes hors dossier", async () => {
    assert.equal(await canAccessProcedureAct(direction, horsDossier("avocat")), true);
  });

  it("un client est refusé, même sur un acte à son nom", async () => {
    assert.equal(requireStaffForLegalActs(client), false);
    assert.equal(await canAccessProcedureAct(client, horsDossier("client")), false);
  });

  it("la liste est limitée à l'auteur, sauf pour la direction", () => {
    assert.deepEqual(buildProcedureActListWhere(avocat), { createdByUserId: "avocat" });
    assert.deepEqual(buildProcedureActListWhere(avocat, { unassigned: true }), {
      AND: [{ createdByUserId: "avocat" }, { matterId: null }],
    });
    assert.deepEqual(buildProcedureActListWhere(direction), {});
  });
});
