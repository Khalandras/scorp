import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SiteRole } from "@khalandras/db-scorp";
import { canAccessProcedureAct, requireStaffForLegalActs } from "@/lib/legal-acts/procedure-act-access";
import {
  buildProcedureActListWhere,
  SUBMITTED_BY_CLIENT,
  VISIBLE_TO_STAFF,
} from "@/lib/legal-acts/procedure-act-list-where";

const user = (id: string, siteRole: SiteRole) => ({
  id,
  siteRole,
  isCeo: false,
  khandralasModerator: false,
});
const avocat = user("avocat", SiteRole.ASSISTANT);
const direction = user("direction", SiteRole.MANAGER);
const client = user("client", SiteRole.CLIENT);
const acte = (createdByUserId: string, paramsJson: object, remisLe: Date | null) => ({
  matterId: null,
  createdByUserId,
  paramsJson: paramsJson as never,
  clientContributeClosedAt: remisLe,
  status: "DRAFT" as const,
});
const horsDossier = (createdByUserId: string) => acte(createdByUserId, {}, null);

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

  it("la liste d'un avocat : ses actes et les actes remis par des clients", () => {
    assert.deepEqual(buildProcedureActListWhere(avocat), {
      AND: [
        { OR: [{ createdByUserId: "avocat" }, { AND: [SUBMITTED_BY_CLIENT, { matterId: null }] }] },
        VISIBLE_TO_STAFF,
      ],
    });
    assert.deepEqual(buildProcedureActListWhere(direction), VISIBLE_TO_STAFF);
  });
});

describe("actes préparés par un client", () => {
  const origine = { clientOrigin: true };

  it("le brouillon non remis reste privé, même pour la direction", async () => {
    const brouillon = acte("client", origine, null);
    assert.equal(await canAccessProcedureAct(avocat, brouillon), false);
    assert.equal(await canAccessProcedureAct(direction, brouillon), false);
  });

  it("une fois remis, tout avocat peut le relire, jamais un autre client", async () => {
    const remis = acte("client", origine, new Date());
    assert.equal(await canAccessProcedureAct(avocat, remis), true);
    assert.equal(await canAccessProcedureAct(user("autre", SiteRole.CLIENT), remis), false);
  });
});
