import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveEngagementParams } from "@/lib/contracts/engagements/engagement-registry";
import { renderEngagementDocument } from "@/lib/contracts/engagements/render-engagement-document";

describe("renderEngagementDocument", () => {
  it("humane contient montants et HUD", () => {
    const params = resolveEngagementParams("humane_labs", {
      amountMandatStrategique: 90_000,
      clientLegalName: "Humane Labs",
    });
    const html = renderEngagementDocument("humane_labs", params);
    assert.match(html, /Humane Labs/);
    assert.match(html, /\$90,000/);
    assert.match(html, /hud-band/);
  });

  it("générique avec module media", () => {
    const params = resolveEngagementParams("enterprise_mandate", {
      clientLegalName: "Acme Corp",
      modules: { mediaTraining: true, crisisCell: false, dojLiaison: false },
    });
    const html = renderEngagementDocument("enterprise_mandate", params);
    assert.match(html, /Acme Corp/);
    assert.match(html, /media training/i);
  });

  it("enquête avec matterRef et module dossier", () => {
    const params = resolveEngagementParams("investigation_mandate", {
      clientLegalName: "Dynasty 8",
      matterRef: "AFF-2026-42",
      modules: { evidenceBinder: true, privateInvestigation: true },
    });
    const html = renderEngagementDocument("investigation_mandate", params);
    assert.match(html, /AFF-2026-42/);
    assert.match(html, /dossier probatoire/i);
  });

  it("affiche la durée en semaines", () => {
    const params = resolveEngagementParams("penal_fee_agreement", {
      clientLegalName: "Client Test",
      dureeSemaines: 4,
    });
    const html = renderEngagementDocument("penal_fee_agreement", params);
    assert.match(html, /4 semaines/);
  });

  it("affiche la clause pro bono sans échéancier", () => {
    const params = resolveEngagementParams("penal_fee_agreement", {
      clientLegalName: "Client Test",
      proBono: true,
      dureeSemaines: 8,
      modules: { comparution: true, plea: true, proces: true },
    });
    const html = renderEngagementDocument("penal_fee_agreement", params);
    assert.match(html, /pro bono/i);
    assert.match(html, /Total financier convenu : 0/);
    assert.doesNotMatch(html, /Retard de paiement/i);
  });

  it("affiche un tableau d'échéances structuré", () => {
    const params = resolveEngagementParams("enterprise_mandate", {
      clientLegalName: "Test SA",
      paymentSchedule: [
        { id: "1", label: "Acompte", kind: "percent", value: 50, dueRule: "on_sign" },
        {
          id: "2",
          label: "Solde",
          kind: "percent",
          value: 50,
          dueRule: "days_after_sign",
          dueOffset: 30,
        },
      ],
    });
    const html = renderEngagementDocument("enterprise_mandate", params);
    assert.match(html, /Échéancier structuré/i);
    assert.match(html, /Acompte/);
    assert.match(html, /<table class="pay-schedule"/);
  });

  it("omiet la table hebdo 100 % redondante et affiche la majoration retard", () => {
    const params = resolveEngagementParams("enterprise_mandate", {
      clientLegalName: "Hebdo SA",
      billingCadence: "WEEKLY",
      paymentSchedule: [],
      latePaymentPercentPerDay: 2,
      latePaymentGraceDays: 7,
      amountDepassementHoraire: 0,
    });
    const html = renderEngagementDocument("enterprise_mandate", params);
    assert.doesNotMatch(html, /<table class="pay-schedule"/);
    assert.match(html, /Retard de paiement/i);
  });

  it("embarque la police de signature client choisie", () => {
    const params = resolveEngagementParams("enterprise_mandate", {
      clientLegalName: "Test SA",
      clientRepresentativeName: "Jean Dupont",
      clientSignatureFont: "Dancing Script",
    });
    const html = renderEngagementDocument("enterprise_mandate", params, {
      engagementId: "eng_test_sig",
    });
    assert.match(html, /scorp-signature-fonts/);
    assert.match(html, /Dancing Script/);
  });
});