import test from "node:test";
import assert from "node:assert/strict";
import {
  canOpenStep,
  deriveWizardStep,
  completedSteps,
  getNextStepMessage,
} from "@/lib/b2b/b2b-convention-wizard";

test("deriveWizardStep sans partenaire", () => {
  assert.equal(deriveWizardStep({ counterpartyId: "" }), "partner");
});

test("deriveWizardStep sans agreement enregistré", () => {
  assert.equal(deriveWizardStep({ counterpartyId: "org-b" }), "content");
});

test("canOpenStep documents sans agreement", () => {
  assert.equal(canOpenStep("documents", { counterpartyId: "x" }), false);
});

test("completedSteps après create", () => {
  const done = completedSteps({
    counterpartyId: "b",
    agreementId: "id-1",
    status: "DRAFT",
  });
  assert.ok(done.has("partner"));
  assert.ok(done.has("content"));
  assert.ok(done.has("validate"));
  assert.equal(done.has("documents"), false);
});

test("getNextStepMessage ACTIVE propose scroll_documents", () => {
  const msg = getNextStepMessage({ status: "ACTIVE" });
  assert.equal(msg.action, "scroll_documents");
  assert.ok(msg.actionLabel);
});

test("getNextStepMessage PENDING_COUNTERPARTY propose scroll_invite", () => {
  const msg = getNextStepMessage({ status: "PENDING_COUNTERPARTY" });
  assert.equal(msg.action, "scroll_invite");
});