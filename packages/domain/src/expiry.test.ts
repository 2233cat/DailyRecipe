import { describe, expect, it } from "vitest";
import { calculateExpiry } from "./expiry";
import type { ExpiryRule } from "./pantry";

const ingredientId = "11111111-1111-4111-8111-111111111111";

const milkRules: ExpiryRule[] = [
  {
    id: "22222222-2222-4222-8222-222222222222",
    ingredientId,
    storageMethod: "refrigerated",
    containerState: "sealed",
    shelfLifeDays: 7,
    source: "cookcook-default",
    version: "1.0.0",
    isActive: true,
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    ingredientId,
    storageMethod: "refrigerated",
    containerState: "opened",
    shelfLifeDays: 3,
    source: "cookcook-default",
    version: "1.0.0",
    isActive: true,
  },
];

describe("calculateExpiry", () => {
  it("prefers a user date over printed and estimated dates", () => {
    const result = calculateExpiry({
      purchasedOn: "2026-09-01",
      openedOn: "2026-09-03",
      printedExpiryDate: "2026-09-10",
      userExpiryDate: "2026-09-12",
      storageMethod: "refrigerated",
      expiryRules: milkRules,
      today: "2026-09-09",
    });

    expect(result).toMatchObject({
      expiresOn: "2026-09-12",
      source: "user",
      daysRemaining: 3,
      status: "expiring_soon",
      estimated: false,
    });
  });

  it("uses the printed date before a rule estimate", () => {
    const result = calculateExpiry({
      purchasedOn: "2026-09-01",
      printedExpiryDate: "2026-10-02",
      printedDateType: "best_before",
      storageMethod: "refrigerated",
      expiryRules: milkRules,
      today: "2026-09-21",
    });

    expect(result).toMatchObject({
      expiresOn: "2026-10-02",
      source: "printed",
      dateType: "best_before",
      daysRemaining: 11,
      status: "fresh",
    });
  });

  it("uses the opened rule and the opened date for a rule estimate", () => {
    const result = calculateExpiry({
      purchasedOn: "2026-09-01",
      openedOn: "2026-09-10",
      storageMethod: "refrigerated",
      expiryRules: milkRules,
      today: "2026-09-12",
    });

    expect(result).toEqual({
      expiresOn: "2026-09-13",
      source: "rule_estimated",
      dateType: "use_by",
      daysRemaining: 1,
      status: "expiring_soon",
      estimated: true,
      ruleId: "33333333-3333-4333-8333-333333333333",
      ruleVersion: "1.0.0",
    });
  });

  it("returns unknown when no date or matching rule exists", () => {
    const result = calculateExpiry({
      purchasedOn: "2026-09-01",
      storageMethod: "frozen",
      expiryRules: milkRules,
      today: "2026-09-02",
    });

    expect(result).toMatchObject({
      expiresOn: null,
      source: "unknown",
      status: "unknown",
      estimated: false,
    });
  });

  it("marks dates before today as expired", () => {
    const result = calculateExpiry({
      purchasedOn: "2026-09-01",
      userExpiryDate: "2026-09-20",
      storageMethod: "refrigerated",
      expiryRules: milkRules,
      today: "2026-09-21",
    });

    expect(result).toMatchObject({
      daysRemaining: -1,
      status: "expired",
    });
  });
});
