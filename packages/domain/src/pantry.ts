import { z } from "zod";
import { ConfidenceSchema, IsoDateSchema, IsoDateTimeSchema, UuidSchema } from "./common";

export const StorageMethodSchema = z.enum(["ambient", "refrigerated", "frozen"]);
export type StorageMethod = z.infer<typeof StorageMethodSchema>;

export const ContainerStateSchema = z.enum(["sealed", "opened"]);
export type ContainerState = z.infer<typeof ContainerStateSchema>;

export const ExpirySourceSchema = z.enum(["printed", "rule_estimated", "user", "unknown"]);
export type ExpirySource = z.infer<typeof ExpirySourceSchema>;

export const ExpiryDateTypeSchema = z.enum(["production", "best_before", "use_by", "unknown"]);
export type ExpiryDateType = z.infer<typeof ExpiryDateTypeSchema>;

export const ExpiryStatusSchema = z.enum(["unknown", "expired", "expiring_soon", "fresh"]);
export type ExpiryStatus = z.infer<typeof ExpiryStatusSchema>;

export const PantryImportSessionStatusSchema = z.enum([
  "draft",
  "uploading",
  "analyzing",
  "ready",
  "confirmed",
  "failed",
]);
export type PantryImportSessionStatus = z.infer<typeof PantryImportSessionStatusSchema>;

export const PantryImportItemStatusSchema = z.enum(["pending", "confirmed", "rejected"]);
export type PantryImportItemStatus = z.infer<typeof PantryImportItemStatusSchema>;

export const BoundingBoxSchema = z.object({
  x: z.number().min(0),
  y: z.number().min(0),
  width: z.number().positive(),
  height: z.number().positive(),
});
export type BoundingBox = z.infer<typeof BoundingBoxSchema>;

export const IngredientSchema = z.object({
  id: UuidSchema,
  nameZh: z.string().min(1),
  nameEn: z.string().min(1),
  aliases: z.array(z.string().min(1)).default([]),
  category: z.string().min(1),
  defaultUnit: z.string().min(1),
  defaultStorage: StorageMethodSchema,
  source: z.string().min(1).optional(),
});
export type Ingredient = z.infer<typeof IngredientSchema>;

export const ExpiryRuleSchema = z.object({
  id: UuidSchema,
  ingredientId: UuidSchema,
  storageMethod: StorageMethodSchema,
  containerState: ContainerStateSchema,
  shelfLifeDays: z.number().int().positive().max(3650),
  source: z.string().min(1),
  version: z.string().min(1),
  isActive: z.boolean().default(true),
});
export type ExpiryRule = z.infer<typeof ExpiryRuleSchema>;

export const PantryLotSchema = z.object({
  id: UuidSchema,
  userId: UuidSchema,
  ingredientId: UuidSchema,
  quantity: z.number().positive(),
  unit: z.string().min(1),
  storageMethod: StorageMethodSchema,
  purchasedOn: IsoDateSchema,
  openedOn: IsoDateSchema.nullable().default(null),
  printedExpiryDate: IsoDateSchema.nullable().default(null),
  actualExpiryDate: IsoDateSchema,
  expirySource: ExpirySourceSchema,
  expiryDateType: ExpiryDateTypeSchema,
  notes: z.string().max(1000).nullable().default(null),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
});
export type PantryLot = z.infer<typeof PantryLotSchema>;

export const PantryImportSessionSchema = z.object({
  id: UuidSchema,
  userId: UuidSchema,
  status: PantryImportSessionStatusSchema,
  imageObjectKeys: z.array(z.string().min(1)).default([]),
  modelProvider: z.string().min(1).nullable().default(null),
  modelName: z.string().min(1).nullable().default(null),
  modelVersion: z.string().min(1).nullable().default(null),
  errorMessage: z.string().max(2000).nullable().default(null),
  expiresAt: IsoDateTimeSchema.nullable().default(null),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
});
export type PantryImportSession = z.infer<typeof PantryImportSessionSchema>;

export const PantryImportedItemSchema = z.object({
  id: UuidSchema,
  sessionId: UuidSchema,
  rawName: z.string().min(1),
  ingredientHint: z.string().min(1).nullable(),
  ingredientId: UuidSchema.nullable(),
  quantity: z.number().positive().nullable(),
  unit: z.string().min(1).nullable(),
  netContent: z.string().min(1).nullable(),
  storageHint: StorageMethodSchema.nullable(),
  productionDate: IsoDateSchema.nullable(),
  extractedExpiryDate: IsoDateSchema.nullable(),
  shelfLifeText: z.string().min(1).nullable(),
  dateType: ExpiryDateTypeSchema,
  confidence: ConfidenceSchema,
  needsReview: z.boolean(),
  reviewReasons: z.array(z.string().min(1)).default([]),
  boundingBox: BoundingBoxSchema.nullable(),
  status: PantryImportItemStatusSchema,
  rawPayload: z.unknown().optional(),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
});
export type PantryImportedItem = z.infer<typeof PantryImportedItemSchema>;

export const PantryExtractedItemSchema = z.object({
  rawName: z.string().min(1),
  ingredientHint: z.string().min(1).nullable(),
  quantity: z.number().positive().nullable(),
  unit: z.string().min(1).nullable(),
  netContent: z.string().min(1).nullable(),
  storageHint: StorageMethodSchema.nullable(),
  productionDate: IsoDateSchema.nullable(),
  expiryDate: IsoDateSchema.nullable(),
  shelfLifeText: z.string().min(1).nullable(),
  dateType: ExpiryDateTypeSchema,
  confidence: ConfidenceSchema,
  needsReview: z.boolean().default(false),
  boundingBox: BoundingBoxSchema.nullable().default(null),
});
export type PantryExtractedItem = z.infer<typeof PantryExtractedItemSchema>;

export const PantryExtractionSchema = z.object({
  items: z.array(PantryExtractedItemSchema),
});
export type PantryExtraction = z.infer<typeof PantryExtractionSchema>;

export const ExpiryDecisionSchema = z.object({
  expiresOn: IsoDateSchema.nullable(),
  source: ExpirySourceSchema,
  dateType: ExpiryDateTypeSchema,
  daysRemaining: z.number().int().nullable(),
  status: ExpiryStatusSchema,
  estimated: z.boolean(),
  ruleId: UuidSchema.nullable(),
  ruleVersion: z.string().min(1).nullable(),
});
export type ExpiryDecision = z.infer<typeof ExpiryDecisionSchema>;
