import { describe, expect, it } from "vitest";
import { normalizePantryExtraction } from "./pantry-normalization";

describe("normalizePantryExtraction", () => {
  it("keeps high-confidence items without review", () => {
    const items = normalizePantryExtraction({
      items: [
        {
          rawName: "Milk",
          ingredientHint: "milk",
          quantity: 1,
          unit: "carton",
          netContent: "250 mL",
          storageHint: "refrigerated",
          productionDate: "2026-09-01",
          expiryDate: "2026-10-02",
          shelfLifeText: "6 months",
          dateType: "best_before",
          confidence: 0.92,
          needsReview: false,
        },
      ],
    });

    const item = items[0]!;
    expect(item).toMatchObject({
      needsReview: false,
      reviewReasons: [],
    });
  });

  it("forces review for low confidence and invalid date ranges", () => {
    const items = normalizePantryExtraction({
      items: [
        {
          rawName: "Yogurt",
          ingredientHint: null,
          quantity: 2,
          unit: "cup",
          netContent: null,
          storageHint: "refrigerated",
          productionDate: "2026-10-03",
          expiryDate: "2026-10-01",
          shelfLifeText: null,
          dateType: "best_before",
          confidence: 0.72,
          needsReview: false,
        },
      ],
    });

    const item = items[0]!;
    expect(item.needsReview).toBe(true);
    expect(item.reviewReasons).toEqual(["low_confidence", "invalid_date_range"]);
  });
});
