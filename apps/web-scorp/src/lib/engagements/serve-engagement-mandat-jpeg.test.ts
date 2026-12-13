import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  portalEngagementMandatJpegUrl,
  publicEngagementSharePageUrl,
} from "@/lib/contracts/engagements/engagement-render-storage";

describe("mandat URL courtes", () => {
  it("staff mandat.jpg sans numéro de révision", () => {
    const id = "cmxlw66at0007honyov4tb9jj";
    assert.equal(
      portalEngagementMandatJpegUrl(id),
      "/api/portal/engagements/cmxlw66at0007honyov4tb9jj/mandat.jpg",
    );
    assert.ok(!portalEngagementMandatJpegUrl(id).includes("/revisions/"));
  });

  it("page partage /m/{id}", () => {
    const id = "cmxlw66at0007honyov4tb9jj";
    assert.equal(
      publicEngagementSharePageUrl(id, "https://scorp.khalandras.eu"),
      "https://scorp.khalandras.eu/m/cmxlw66at0007honyov4tb9jj",
    );
  });
});