import { PantryExtractionSchema, type PantryExtractedItem, type StorageMethod } from "./pantry";
import { normalizeMeasurement } from "./units";

export const PANTRY_CONFIDENCE_THRESHOLD = 0.85;

export interface NormalizedPantryItem extends PantryExtractedItem {
  storageHint: StorageMethod | null;
  needsReview: boolean;
  reviewReasons: string[];
}

function hasInvalidDateRange(productionDate: string | null, expiryDate: string | null): boolean {
  return Boolean(productionDate && expiryDate && expiryDate < productionDate);
}

export function normalizePantryExtraction(input: unknown): NormalizedPantryItem[] {
  const extraction = PantryExtractionSchema.parse(input);

  return extraction.items.map((item) => {
    const reviewReasons: string[] = [];

    if (item.confidence < PANTRY_CONFIDENCE_THRESHOLD) {
      reviewReasons.push("low_confidence");
    }
    if (item.needsReview) {
      reviewReasons.push("model_requested_review");
    }
    if (hasInvalidDateRange(item.productionDate, item.expiryDate)) {
      reviewReasons.push("invalid_date_range");
    }

    const measurement = normalizeMeasurement(item);
    if (item.netContent && (measurement.quantity === null || measurement.unit === null)) {
      reviewReasons.push("unit_uncertain");
    }

    return {
      ...item,
      quantity: measurement.quantity,
      unit: measurement.unit,
      needsReview: reviewReasons.length > 0,
      reviewReasons,
    };
  });
}
