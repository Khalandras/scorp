import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { renderContractDocument } from "@/lib/contracts/render-document";
import type { ContractPayload } from "@/lib/contracts/types";

const payload: ContractPayload = {
  employer: {
    legalName: "S·CORP.",
    tradeName: "S·CORP.",
    addressBlock: "Los Santos, San Andreas",
    representativeName: "Maître Zachary Sinclair",
    representativeTitle: "Représentant légal",
    ibanPro: "LS7696599043",
  },
  employee: {
    civility: "M.",
    fullName: "Alex Martin",
    phoneRp: "555-9999",
    ibanPersonal: "LS7696599043",
  },
  contract: {
    jobTitle: "Collaborateur confirmé",
    contractDate: "2026-02-01",
    grade: "confirmed",
    internalRulesVersion: "RI-SCORP-2026.01",
  },
  pay: {
    weeklyAmount: 27000,
    paymentFrequency: "hebdomadaire",
    trialEnabled: false,
    compensationModel: "FIXED",
    weeklyMaxAmount: 27000,
  },
  firm: { signingLawyerName: "Maître Zachary Sinclair" },
  sector: {
    packId: "justice_mairie_cabinet",
    labelFr: "Justice / Mairie (cabinet)",
    sectorId: "justice_mairie",
  },
  clauses: ["confidentiality_strict"],
  meta: {
    labelPackId: "cabinet",
    signatureFonts: { employer: "Caveat", employee: "Dancing Script" },
  },
};

describe("renderContractDocument", () => {
  it("contrat complet certified-full sans orphelins ni note RP", () => {
    const html = renderContractDocument({
      payload,
      presetId: "certified-full",
      docStatus: "FINAL",
      contractId: "cltest123456789",
    });
    assert.ok(!html.includes("{{"));
    assert.ok(!html.toLowerCase().includes("lecture rp"));
    assert.ok(!html.includes("signature-typo-note"));
    assert.ok(!html.includes("Représentation stylisée du nom"));
    assert.ok(html.includes("signature-script"));
    assert.ok(html.includes("Alex Martin"));
    assert.ok(html.includes("LS76 9659 9043"));
    assert.ok(html.includes("Confidentialité") || html.includes("confidentialit"));
    assert.ok(html.includes('<div class="seal-inline"'));
    assert.ok(html.includes('class="seal-img"'));
    assert.ok(html.includes('class="seal-footer"'));
    assert.ok(html.includes("data:image/png;base64,"));
    assert.ok(!html.includes("scorp-seal.svg"));
    assert.ok(html.includes("hud-band"));
    assert.ok(html.includes("#ffffff") || html.includes("#fafaf8"));
    assert.ok(html.includes("#1a1a1a"));
    assert.ok(html.includes("Cormorant Garamond"));
    assert.ok(html.includes("Orbitron"));
    assert.ok(!html.includes("#22d3ee"));
    assert.ok(!html.includes("#e879f9"));
    assert.ok(html.includes("#9a7b1c") || html.includes("9a7b1c"));
    assert.ok(!html.includes("clip-path"));
    assert.ok(html.includes("Code juridique de l'IRS") || html.includes("Code IRS"));
    assert.ok(html.includes("ch. 11, art. 24.3") || html.includes("90 %"));
    assert.ok(!html.includes("7 à 15") && !html.includes("7 à quinze"));
    assert.ok(/## 12\. Signatures/.test(html) || html.includes("12. Signatures"));
    assert.ok(html.includes("Définitions"));
    assert.ok(html.includes("Protection des intérêts"));
    assert.ok(!html.includes("fonts.googleapis.com"));
    assert.ok(html.includes('name="scorp-signature-fonts"'));
    assert.ok(!html.includes("Pour l&apos;employeur") && !html.includes("Pour l'employeur"));
  });

  it("certification sans doublon trade/legal identiques", () => {
    const html = renderContractDocument({
      payload: {
        ...payload,
        employer: { ...payload.employer, tradeName: "S·CORP.", legalName: "S·CORP." },
      },
      presetId: "certified-full",
      docStatus: "FINAL",
      contractId: "cltest123456789",
    });
    assert.ok(!html.includes("S·CORP. · S·CORP."));
  });

  it("rend la fiche salarié avec fiche-hero sans readout BRM", () => {
    const html = renderContractDocument({
      payload,
      presetId: "employee-fiche",
      docStatus: "FINAL",
      contractId: "cltest123456789",
    });
    assert.ok(html.includes("Fiche d'embauche"));
    assert.ok(html.includes("fiche-hero"));
    assert.ok(!html.includes("#22d3ee"));
    assert.ok(!html.includes("#e879f9"));
    assert.ok(!html.includes("<dt>BRM</dt>"));
    assert.ok(!html.includes('<dl class="hud-readout"'));
    assert.ok(html.includes("En bref") || html.includes("missionsSummaryBullets") || html.includes("Missions"));
    assert.ok(html.includes("doc--sheet"));
    assert.ok(html.includes('name="scorp-raster-profile" content="fiche"'));
    assert.ok(html.includes("fiche-hero-payline"));
    assert.ok(html.includes(".doc--sheet .fiche-hero"));
    assert.ok(html.includes("width: 100%"));
    assert.ok(html.includes("margin: 0 0 16px"));
    assert.ok(!html.match(/\.doc--sheet \.fiche-hero[\s\S]*?margin: -8mm/));
    assert.ok(!html.match(/\.fiche-hero \{[\s\S]*?margin: -12mm/));
    assert.ok(html.includes("@page { margin: 0 0 8mm 0;"));
    assert.ok(!html.includes('<img class="seal-footer"'));
    assert.ok(html.includes("seal-inline"));
  });

  it("priorise la signature PNG employeur si fournie", () => {
    const html = renderContractDocument({
      payload: {
        ...payload,
        employer: { ...payload.employer, representativeName: "Jean Dupont" },
      },
      presetId: "certified-full",
      docStatus: "FINAL",
      employerKind: "ORGANIZATION",
      contractId: "cltestorg12345678",
      employerSignatureDataUrl: "data:image/png;base64,AAAA",
    });
    assert.ok(html.includes("cabinet-signature"));
    assert.ok(html.includes("data:image/png;base64,AAAA"));
    assert.ok(html.includes('name="scorp-employer-sig-png"'));
    const main = html.match(/<main>([\s\S]*?)<\/main>/)?.[1] ?? "";
    const sigBlock = main.match(/block--signatures[\s\S]*?<\/section>/)?.[0] ?? "";
    assert.ok(sigBlock.includes("cabinet-signature"));
    assert.equal((sigBlock.match(/class="signature-script"/g) ?? []).length, 1);
  });

  it("signatures typo pour contrat ORGANIZATION final", () => {
    const html = renderContractDocument({
      payload: {
        ...payload,
        employer: {
          ...payload.employer,
          representativeName: "Jean Dupont",
        },
        employee: { ...payload.employee, fullName: "Marie Martin" },
      },
      presetId: "certified-full",
      docStatus: "FINAL",
      employerKind: "ORGANIZATION",
      contractId: "cltestorg12345678",
    });
    assert.ok(html.includes("signature-script"));
    assert.ok(html.includes("Jean Dupont"));
    assert.ok(html.includes("Marie Martin"));
    assert.ok(!html.includes("cabinet-signature-zachary-sinclair.png"));
    assert.ok(html.includes("font-family:'Caveat', cursive"));
  });

  it("sommaire sans double numérotation", () => {
    const html = renderContractDocument({
      payload,
      presetId: "certified-full",
      docStatus: "DRAFT",
      contractId: "cltest123456789",
    });
    assert.ok(html.includes('class="doc-toc"'));
    assert.ok(!html.includes("1. 1."));
  });

  it("affiche le filigrane brouillon", () => {
    const html = renderContractDocument({
      payload,
      presetId: "certified-full",
      docStatus: "DRAFT",
      contractId: "cltest123456789",
    });
    assert.ok(html.includes("watermark-draft"));
    assert.ok(!html.includes('<div class="seal-inline"'));
    assert.ok(!html.includes('class="seal-footer"'));
  });
});