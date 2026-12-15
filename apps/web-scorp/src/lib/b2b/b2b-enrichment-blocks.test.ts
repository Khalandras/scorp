import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatB2bEnrichmentBlocks } from "@/lib/b2b/b2b-enrichment-blocks";

describe("formatB2bEnrichmentBlocks", () => {
  it("formate un quota garage", () => {
    const blocks = formatB2bEnrichmentBlocks({
      lines: [
        {
          kind: "ad_hoc",
          id: "x",
          label: "Dépannage",
          unitPrice: 0,
          lineType: "in_kind_quota",
          quotaQuantity: 5,
          periodLabel: "mois",
          serviceLabel: "Réparation gratuite",
        },
      ],
      articles: [],
      partyALegalName: "Garage A",
      partyBLegalName: "Client B",
      activationMode: "CO_PRESENT_ATTEST",
      cabinetVisaPolicy: "NONE",
    });
    assert.ok(blocks.inKindBlock.includes("5"));
    assert.ok(blocks.inKindBlock.includes("Réparation gratuite"));
  });

  it("remise catalogue hors lineItemsBlock", () => {
    const blocks = formatB2bEnrichmentBlocks({
      lines: [
        {
          kind: "org_catalog",
          id: "o1",
          offeringId: "o1",
          label: "Remise 30 %",
          unitPrice: 0,
          lineType: "discount",
          discountPercent: 30,
          direction: "a_to_b",
        },
      ],
      articles: [],
      partyALegalName: "A",
      partyBLegalName: "B",
      activationMode: "CO_PRESENT_ATTEST",
      cabinetVisaPolicy: "NONE",
    });
    assert.ok(blocks.discountsBlock.includes("30"));
    assert.ok(!blocks.lineItemsBlock?.includes("30 USD"));
  });
});