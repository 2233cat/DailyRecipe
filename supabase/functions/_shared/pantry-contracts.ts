import { z } from "zod";

export const StorageMethodSchema = z.enum(["ambient", "refrigerated", "frozen"]);
export const ExpiryDateTypeSchema = z.enum(["production", "best_before", "use_by", "unknown"]);

export const PantryExtractedItemSchema = z.object({
  rawName: z.string().min(1),
  ingredientHint: z.string().min(1).nullable(),
  quantity: z.number().positive().nullable(),
  unit: z.string().min(1).nullable(),
  netContent: z.string().min(1).nullable(),
  storageHint: StorageMethodSchema.nullable(),
  productionDate: z.string().date().nullable(),
  expiryDate: z.string().date().nullable(),
  shelfLifeText: z.string().min(1).nullable(),
  dateType: ExpiryDateTypeSchema,
  confidence: z.number().min(0).max(1),
  needsReview: z.boolean().default(false),
  boundingBox: z
    .object({
      x: z.number().min(0),
      y: z.number().min(0),
      width: z.number().positive(),
      height: z.number().positive(),
    })
    .nullable()
    .default(null),
});

export const PantryExtractionSchema = z.object({
  items: z.array(PantryExtractedItemSchema),
});

export type PantryExtractedItem = z.infer<typeof PantryExtractedItemSchema>;

export interface NormalizedPantryItem extends PantryExtractedItem {
  needsReview: boolean;
  reviewReasons: string[];
}

const unitAliases: Record<string, string> = {
  g: "g",
  gram: "g",
  grams: "g",
  克: "g",
  kg: "kg",
  kilogram: "kg",
  kilograms: "kg",
  千克: "kg",
  公斤: "kg",
  ml: "mL",
  milliliter: "mL",
  milliliters: "mL",
  毫升: "mL",
  l: "L",
  liter: "L",
  liters: "L",
  升: "L",
  个: "piece",
  枚: "piece",
  只: "piece",
  粒: "piece",
  根: "piece",
  片: "piece",
  piece: "piece",
  盒: "box",
  carton: "box",
  袋: "bag",
  bag: "bag",
  瓶: "bottle",
  bottle: "bottle",
  罐: "can",
  can: "can",
  包: "pack",
  pack: "pack",
};

function normalizeUnit(value: string | null) {
  if (!value) return null;
  const normalized = value.normalize("NFKC").trim().toLowerCase();
  return unitAliases[normalized] ?? value.normalize("NFKC").trim();
}

function normalizeMeasurement(item: PantryExtractedItem) {
  let quantity = item.quantity;
  let unit = normalizeUnit(item.unit);
  let converted = false;
  if ((quantity === null || unit === null) && item.netContent) {
    const match = /^(\d+(?:\.\d+)?)\s*([a-zA-Z\u4e00-\u9fff]+)$/.exec(
      item.netContent.normalize("NFKC").trim(),
    );
    if (match) {
      quantity = quantity ?? Number(match[1]);
      unit = unit ?? normalizeUnit(match[2]);
      converted = true;
    }
  }
  if (quantity !== null && unit === "kg") {
    quantity *= 1000;
    unit = "g";
    converted = true;
  }
  if (quantity !== null && unit === "L") {
    quantity *= 1000;
    unit = "mL";
    converted = true;
  }
  return { quantity, unit, converted };
}

export const PANTRY_CONFIDENCE_THRESHOLD = 0.85;

export function normalizePantryExtraction(input: unknown): NormalizedPantryItem[] {
  const extraction = PantryExtractionSchema.parse(input);
  return extraction.items.map((item) => {
    const reviewReasons: string[] = [];
    if (item.confidence < PANTRY_CONFIDENCE_THRESHOLD) reviewReasons.push("low_confidence");
    if (item.needsReview) reviewReasons.push("model_requested_review");
    if (item.productionDate && item.expiryDate && item.expiryDate < item.productionDate) {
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
