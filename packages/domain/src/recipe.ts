import { z } from "zod";
import { IsoDateTimeSchema, LocaleSchema } from "./common";

export const TranslationStatusSchema = z.enum(["source", "machine", "reviewed"]);
export type TranslationStatus = z.infer<typeof TranslationStatusSchema>;

export const RecipeIngredientSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  ingredientId: z.string().uuid().optional(),
  amount: z.union([z.number(), z.string()]).optional(),
  unit: z.string().min(1).optional(),
  rawText: z.string().min(1).optional(),
  optional: z.boolean().optional(),
});
export type RecipeIngredient = z.infer<typeof RecipeIngredientSchema>;

export const RecipeStepSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().positive(),
  instruction: z.string().min(1),
  durationMinutes: z.number().int().positive().optional(),
});
export type RecipeStep = z.infer<typeof RecipeStepSchema>;

export const RecipeTranslationSchema = z.object({
  locale: LocaleSchema,
  title: z.string().min(1),
  subtitle: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
  ingredientLines: z.array(z.string().min(1)),
  steps: z.array(z.string().min(1)),
  status: TranslationStatusSchema,
  provider: z.string().min(1).optional(),
  reviewedBy: z.string().uuid().optional(),
  translatedAt: IsoDateTimeSchema.optional(),
});
export type RecipeTranslation = z.infer<typeof RecipeTranslationSchema>;

export const RecipeTranslationsSchema = z.object({
  "zh-CN": RecipeTranslationSchema.optional(),
  en: RecipeTranslationSchema.optional(),
});
export type RecipeTranslations = z.infer<typeof RecipeTranslationsSchema>;

export const RecipeStatusSchema = z.enum(["draft", "published", "archived"]);
export type RecipeStatus = z.infer<typeof RecipeStatusSchema>;

export const RecipeVisibilitySchema = z.enum(["private", "public"]);
export type RecipeVisibility = z.infer<typeof RecipeVisibilitySchema>;

export const RecipeSchema = z.object({
  id: z.string().uuid(),
  ownerId: z.string().uuid().nullable(),
  number: z.string().min(1),
  sourceLocale: LocaleSchema,
  translations: RecipeTranslationsSchema,
  tags: z.array(z.string().min(1)),
  ingredients: z.array(RecipeIngredientSchema),
  steps: z.array(RecipeStepSchema),
  timeMinutes: z.number().int().positive(),
  servings: z.number().int().positive(),
  collection: z.string().min(1),
  status: RecipeStatusSchema,
  visibility: RecipeVisibilitySchema,
  cuisine: z.string().min(1).optional(),
  dishType: z.string().min(1).optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  imageUrl: z.string().url().optional(),
  sourceUrl: z.string().url().optional(),
  license: z.string().min(1).optional(),
  attribution: z.string().min(1).optional(),
});
export type Recipe = z.infer<typeof RecipeSchema>;

export const RecipeCardContentSchema = z.object({
  number: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  englishTitle: z.string().min(1),
  imageUrl: z.string().url().optional(),
  tags: z.array(z.string().min(1)),
  ingredients: z.array(
    z.object({
      name: z.string().min(1),
      amount: z.string().min(1),
      optional: z.boolean().optional(),
    }),
  ),
  steps: z.array(z.string().min(1)),
  time: z.string().min(1),
  serves: z.number().int().positive(),
  collection: z.string().min(1),
});
export type RecipeCardContent = z.infer<typeof RecipeCardContentSchema>;

export const RecipeCatalogItemSchema = z.object({
  id: z.string().min(1),
  description: z.string().min(1),
  card: RecipeCardContentSchema,
  translationStatus: TranslationStatusSchema.optional(),
  timeMinutes: z.number().int().positive().optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  cuisine: z.string().min(1).optional(),
  dishType: z.string().min(1).optional(),
});
export type RecipeCatalogItem = z.infer<typeof RecipeCatalogItemSchema>;
