import assert from "node:assert/strict";
import test from "node:test";
import { decisionEntrySchema } from "../lib/validations";

const validDecision = {
  companyId: "company-1",
  action: "HOLD",
  date: "2026-07-17",
  price: "125,40",
  conviction: "MOYENNE",
  fairValueLow: "140",
  fairValueHigh: "180",
  rationale: "La thèse reste valide malgré le bruit de marché.",
  invalidants: "Marge sous 15 %",
  thesisSnapshot: "",
};

test("decision input parses localized decimal values", () => {
  const parsed = decisionEntrySchema.safeParse(validDecision);
  assert.equal(parsed.success, true);
  if (!parsed.success) return;
  assert.equal(parsed.data.price, 125.4);
  assert.equal(parsed.data.fairValueLow, 140);
});

test("decision input rejects an inverted valuation range", () => {
  const parsed = decisionEntrySchema.safeParse({
    ...validDecision,
    fairValueLow: "200",
    fairValueHigh: "150",
  });
  assert.equal(parsed.success, false);
});
