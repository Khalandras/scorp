import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canViewInterOrgAgreement,
  counterpartyCanViewAgreementContent,
} from "@/lib/b2b/b2b-access";
import { InterOrgAgreementStatus, SiteRole } from "@khalandras/db-scorp";

const authorOrg = {
  id: "org-a",
  ownerUserId: "user-a",
  createdByUserId: "user-a",
  status: "ACTIVE" as const,
};
const counterpartyOrg = {
  id: "org-b",
  ownerUserId: "user-b",
  createdByUserId: "user-b",
  status: "ACTIVE" as const,
};

describe("counterpartyCanViewAgreementContent", () => {
  it("brouillon non partagé interdit", () => {
    assert.equal(
      counterpartyCanViewAgreementContent({
        status: InterOrgAgreementStatus.DRAFT,
        counterpartySharedAt: null,
      }),
      false,
    );
  });
  it("brouillon partagé autorisé", () => {
    assert.equal(
      counterpartyCanViewAgreementContent({
        status: InterOrgAgreementStatus.DRAFT,
        counterpartySharedAt: new Date(),
      }),
      true,
    );
  });
});

describe("canViewInterOrgAgreement counterparty draft", () => {
  const agreement = {
    authorOrgId: "org-a",
    counterpartyOrgId: "org-b",
    status: InterOrgAgreementStatus.DRAFT,
    counterpartySharedAt: null,
  };

  it("contrepartie leadership ne voit pas le brouillon non partagé", () => {
    const ok = canViewInterOrgAgreement(
      { id: "user-b", siteRole: SiteRole.CLIENT },
      agreement,
      authorOrg,
      counterpartyOrg,
    );
    assert.equal(ok, false);
  });

  it("contrepartie voit le brouillon partagé", () => {
    const ok = canViewInterOrgAgreement(
      { id: "user-b", siteRole: SiteRole.CLIENT },
      { ...agreement, counterpartySharedAt: new Date() },
      authorOrg,
      counterpartyOrg,
    );
    assert.equal(ok, true);
  });

  it("rédacteur voit le brouillon non partagé", () => {
    const ok = canViewInterOrgAgreement(
      { id: "user-a", siteRole: SiteRole.CLIENT },
      agreement,
      authorOrg,
      counterpartyOrg,
    );
    assert.equal(ok, true);
  });
});