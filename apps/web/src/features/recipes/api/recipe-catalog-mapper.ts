import { cleanRecipeTitle, type Locale, type RecipeCatalogItem } from "@cookcook/domain";
import { getRecipeImageUrl } from "../../../lib/supabase";

export interface RecipeCatalogRow {
  id: string;
  number: string;
  tags: string[];
  time_minutes: number;
  servings: number;
  collection: string;
  image_url: string | null;
  cuisine: string | null;
  dish_type: string | null;
  difficulty: "easy" | "medium" | "hard" | null;
  recipe_translations: Array<{
    locale: Locale;
    title: string;
    subtitle: string | null;
    description: string | null;
    ingredient_lines: string[];
    step_lines: string[];
    status: "source" | "machine" | "reviewed";
  }>;
  recipe_ingredients: Array<{
    id: string;
    name: string;
    amount: number | string | null;
    unit: string | null;
    raw_text: string | null;
    is_optional: boolean;
    position: number;
  }>;
  recipe_steps: Array<{
    id: string;
    step_order: number;
    instruction: string;
  }>;
}

function formatAmount(amount: number | string | null, unit: string | null) {
  if (amount === null || amount === "") return unit?.trim() || "适量";
  return [String(amount).trim(), unit?.trim()].filter(Boolean).join(" ");
}

function translationFor(row: RecipeCatalogRow, locale: Locale) {
  return row.recipe_translations.find((translation) => translation.locale === locale);
}

export function mapRecipeCatalogRow(
  row: RecipeCatalogRow,
  locale: Locale = "zh-CN",
): RecipeCatalogItem {
  const localized = translationFor(row, locale) ?? row.recipe_translations[0];
  const secondaryLocale: Locale = locale === "zh-CN" ? "en" : "zh-CN";
  const secondary = translationFor(row, secondaryLocale);
  const ingredients = [...row.recipe_ingredients].sort((a, b) => a.position - b.position);
  const steps = [...row.recipe_steps].sort((a, b) => a.step_order - b.step_order);

  return {
    id: row.id,
    description: localized?.description ?? localized?.subtitle ?? "",
    card: {
      number: row.number,
      title: cleanRecipeTitle(localized?.title ?? row.number),
      subtitle: localized?.subtitle ?? "",
      englishTitle: secondary?.title ?? localized?.title ?? "",
      ...(row.image_url ? { imageUrl: getRecipeImageUrl(row.image_url) } : {}),
      tags: row.tags,
      ingredients: ingredients.map((ingredient, index) => ({
        name: localized?.ingredient_lines[index] ?? ingredient.raw_text ?? ingredient.name,
        amount: `${formatAmount(ingredient.amount, ingredient.unit)}${ingredient.is_optional ? " · 可选" : ""}`,
        ...(ingredient.is_optional ? { optional: true } : {}),
      })),
      steps:
        localized && localized.step_lines.length > 0
          ? localized.step_lines
          : steps.map((step) => step.instruction),
      time: `${row.time_minutes} MIN`,
      serves: row.servings,
      collection: row.collection,
    },
    translationStatus: localized?.status,
    timeMinutes: row.time_minutes,
    difficulty: row.difficulty ?? undefined,
    cuisine: row.cuisine ?? undefined,
    dishType: row.dish_type ?? undefined,
  };
}
