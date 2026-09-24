import { z } from "zod";
import { IsoDateSchema, UuidSchema } from "./common";
import {
  ExpiryDateTypeSchema,
  ExpirySourceSchema,
  PantryExtractionSchema,
  PantryImportItemStatusSchema,
  StorageMethodSchema,
} from "./pantry";

export const CreatePantryImportRequestSchema = z.object({
  initialObjectKey: z.string().min(1).optional(),
});
export type CreatePantryImportRequest = z.infer<typeof CreatePantryImportRequestSchema>;

export const SavePantryExtractionRequestSchema = PantryExtractionSchema;
export type SavePantryExtractionRequest = z.infer<typeof SavePantryExtractionRequestSchema>;

export const PantryImportItemPatchSchema = z.object({
  itemId: UuidSchema,
  rawName: z.string().min(1).optional(),
  ingredientId: UuidSchema.nullable().optional(),
  quantity: z.number().positive().nullable().optional(),
  unit: z.string().min(1).nullable().optional(),
  storageHint: StorageMethodSchema.nullable().optional(),
  productionDate: IsoDateSchema.nullable().optional(),
  extractedExpiryDate: IsoDateSchema.nullable().optional(),
  dateType: ExpiryDateTypeSchema.optional(),
  status: PantryImportItemStatusSchema.optional(),
});
export type PantryImportItemPatch = z.infer<typeof PantryImportItemPatchSchema>;

export const UpdatePantryImportItemsRequestSchema = z.object({
  items: z.array(PantryImportItemPatchSchema).min(1),
});
export type UpdatePantryImportItemsRequest = z.infer<typeof UpdatePantryImportItemsRequestSchema>;

export const ConfirmPantryImportItemSchema = z.object({
  itemId: UuidSchema,
  ingredientId: UuidSchema,
  quantity: z.number().positive(),
  unit: z.string().min(1),
  storageMethod: StorageMethodSchema,
  purchasedOn: IsoDateSchema,
  openedOn: IsoDateSchema.nullable().optional(),
  printedExpiryDate: IsoDateSchema.nullable().optional(),
  actualExpiryDate: IsoDateSchema,
  expirySource: ExpirySourceSchema,
  expiryDateType: ExpiryDateTypeSchema,
  notes: z.string().max(1000).nullable().optional(),
});
export type ConfirmPantryImportItem = z.infer<typeof ConfirmPantryImportItemSchema>;

export const ConfirmPantryImportRequestSchema = z.object({
  sessionId: UuidSchema,
  items: z.array(ConfirmPantryImportItemSchema).min(1),
});
export type ConfirmPantryImportRequest = z.infer<typeof ConfirmPantryImportRequestSchema>;
