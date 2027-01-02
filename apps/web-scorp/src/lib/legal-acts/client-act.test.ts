import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { scorpDb } from "@khalandras/db-scorp";
import { applyMatterPrefill } from "@/lib/legal-acts/apply-matter-prefill";
import { getClientSelfKeys, parseClientSelfPatch, pickClientSelfParams } from "@/lib/legal-acts/client-act-self";
import { createClientAct, deleteClientAct, findOwnClientAct, saveClientAct } from "@/lib/legal-acts/client-act-service";
import { CLIENT_SELF_TEMPLATES } from "@/lib/legal-acts/client-act-state";
import { getLegalActTemplate } from "@/lib/legal-acts/legal-act-registry";

const KEY = "mise_en_demeure_civile";
type Row = Record<string, unknown>;
const writes: { where: Row; data?: Row }[] = [];
const real = scorpDb.procedureAct;

/** Base simulée : aucun appel réel. */
function fakeDb(row: Row) {
  writes.length = 0;
  const write = async (args: { where: Row; data?: Row }) => {
    writes.push(args);
    return { count: 1 };
  };
  Object.defineProperty(scorpDb, "procedureAct", {
    configurable: true,
    value: { findUnique: async () => row, updateMany: write, deleteMany: write },
  });
}
afterEach(() => Object.defineProperty(scorpDb, "procedureAct", { configurable: true, value: real }));

const act = (extra: Row = {}): Row => ({
  id: "a1",
  templateKey: KEY,
  status: "DRAFT",
  createdByUserId: "alice",
  clientContributeClosedAt: null,
  paramsJson: { clientOrigin: true, dispositif: "note interne", clientDisplayName: "Alice" },
  ...extra,
});
const complet = { recipientLabel: "Société X", factsSummary: "Impayé" };

describe("acte client : droits", () => {
  it("un autre client ne peut ni lire, ni modifier, ni envoyer, ni supprimer", async () => {
    fakeDb(act());
    assert.equal(await findOwnClientAct("bob", "a1"), null);
    for (const r of [
      await saveClientAct("bob", "a1", complet, false),
      await saveClientAct("bob", "a1", complet, true),
      await deleteClientAct("bob", "a1"),
    ]) {
      assert.deepEqual(r, { error: "not_found", status: 404 });
    }
    assert.equal(writes.length, 0);
  });

  it("un acte du cabinet reste invisible, même si son auteur est devenu client", async () => {
    fakeDb(act({ paramsJson: {} }));
    assert.equal(await findOwnClientAct("alice", "a1"), null);
  });

  it("un acte remis ou publié n'est plus modifiable", async () => {
    for (const extra of [{ clientContributeClosedAt: new Date() }, { status: "FINAL" }]) {
      fakeDb(act(extra));
      assert.deepEqual(await saveClientAct("alice", "a1", complet, false), { error: "locked", status: 409 });
      assert.equal(writes.length, 0);
    }
  });

  it("l'envoi verrouille l'acte sans le publier", async () => {
    fakeDb(act());
    assert.deepEqual(await saveClientAct("alice", "a1", complet, true), { ok: true });
    const { where, data } = writes[0]!;
    assert.equal(where.createdByUserId, "alice");
    assert.equal(where.clientContributeClosedAt, null);
    assert.ok(data?.clientContributeClosedAt instanceof Date);
    assert.equal("status" in data!, false);
  });

  it("refuse un envoi incomplet", async () => {
    fakeDb(act());
    const r = await saveClientAct("alice", "a1", { factsSummary: "Impayé" }, true);
    assert.equal("issue" in r && r.issue, "missing_recipient");
  });

  it("refuse la création d'un modèle réservé au cabinet", async () => {
    assert.deepEqual(await createClientAct("alice", "juge_incident"), { error: "template_forbidden", status: 403 });
  });
});

describe("acte client : champs", () => {
  it("refuse les champs du cabinet et les marqueurs serveur", () => {
    for (const key of ["dispositif", "attorneyName", "modules", "clientOrigin", "clientReturnNote", "senderMode"]) {
      assert.throws(() => parseClientSelfPatch(KEY, { [key]: "x" }), /invalid_body/, key);
    }
  });

  it("ne transmet pas les champs internes au client", () => {
    assert.deepEqual(pickClientSelfParams(KEY, { dispositif: "x", attorneyName: "y", amountDue: "1" }), {
      amountDue: "1",
    });
  });

  it("chaque modèle ouvert existe et possède des champs", () => {
    for (const id of CLIENT_SELF_TEMPLATES) {
      assert.ok(getLegalActTemplate(id));
      assert.ok(getClientSelfKeys(id).length > 1, id);
    }
  });
});

describe("rattachement d'un dossier", () => {
  it("complète le vide sans effacer le texte saisi", () => {
    const out = applyMatterPrefill(
      { factsSummary: "Mon texte", clientDisplayName: "", senderMode: "cabinet", matterNumber: "1" },
      { factsSummary: "", clientDisplayName: "Jane", senderMode: "represente", matterNumber: "2" },
    );
    assert.deepEqual(out, {
      factsSummary: "Mon texte",
      clientDisplayName: "Jane",
      senderMode: "represente",
      matterNumber: "2",
    });
  });
});
