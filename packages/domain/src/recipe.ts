export type Locale = "zh-CN" | "en";

export type TranslationStatus = "source" | "machine" | "reviewed";

export interface RecipeIngredient {
  id: string;
  name: string;
  ingredientId?: string;
  amount?: number | string;
  unit?: string;
  rawText?: string;
  optional?: boolean;
}

export interface RecipeStep {
  id: string;
  order: number;
  instruction: string;
  durationMinutes?: number;
}

export interface RecipeTranslation {
  locale: Locale;
  title: string;
  subtitle?: string;
  description?: string;
  ingredientLines: string[];
  steps: string[];
  status: TranslationStatus;
  provider?: string;
  reviewedBy?: string;
  translatedAt?: string;
}

export interface Recipe {
  id: string;
  number: string;
  sourceLocale: Locale;
  translations: Partial<Record<Locale, RecipeTranslation>>;
  tags: string[];
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  timeMinutes: number;
  servings: number;
  collection: string;
  status: "draft" | "published" | "archived";
  sourceUrl?: string;
  license?: string;
  attribution?: string;
}

export interface RecipeCardContent {
  number: string;
  title: string;
  subtitle: string;
  englishTitle: string;
  tags: string[];
  ingredients: Array<{ name: string; amount: string }>;
  steps: string[];
  time: string;
  serves: number;
  collection: string;
}
