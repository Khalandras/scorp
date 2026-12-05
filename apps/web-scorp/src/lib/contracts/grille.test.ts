import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadGrille } from "@/lib/contracts/content-loader";
import { lookupSectorGrade } from "@/lib/contracts/grille";

const ENTERPRISE_SECTOR_IDS = [
  "restaurant",
  "retail",
  "garage",
  "nightlife",
  "services",
  "holding",
  "auto_concession",
  "real_estate",
  "farm_youtools",
  "public_justice_mairie",
  "security",
];

describe("grille secteurs M2", () => {
  it("chaque secteur entreprise a cinq grades", () => {
    const grille = loadGrille();
    for (const sectorId of ENTERPRISE_SECTOR_IDS) {
      const sector = grille.sectors.find((s) => s.id === sectorId);
      assert.ok(sector, `secteur manquant: ${sectorId}`);
      assert.equal(sector.grades.length, 5, `${sectorId} doit avoir 5 grades`);
    }
  });

  it("auto_concession alignée capture Concession / Immo", () => {
    const patron = lookupSectorGrade("auto_concession", "patron");
    const co = lookupSectorGrade("auto_concession", "co_patron");
    assert.equal(patron?.weeklyAmount, 38_000);
    assert.equal(co?.weeklyAmount, 30_000);
  });

  it("real_estate partage les montants Concession / Immo", () => {
    const coAuto = lookupSectorGrade("auto_concession", "co_patron");
    const coImmo = lookupSectorGrade("real_estate", "co_patron");
    assert.equal(coAuto?.weeklyAmount, coImmo?.weeklyAmount);
  });
});