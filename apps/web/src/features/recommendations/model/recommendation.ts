import {
  recommendRandomRecipe,
  recommendRecipeFromPantry,
  type RecipeCatalogItem,
} from "@cookcook/domain";
import type { PantryIngredient } from "../../pantry/api/pantry-repository";

export interface RecommendationResult {
  item: RecipeCatalogItem;
  matchedIngredientIds: string[];
  reason: "pantry_matches" | "no_pantry_matches" | "random";
}

function candidates(items: readonly RecipeCatalogItem[]) {
  return items.map((item) => ({
    recipeId: item.id,
    ingredientNames: item.card.ingredients.map((ingredient) => ingredient.name),
  }));
}

function mapResult(
  items: readonly RecipeCatalogItem[],
  result: ReturnType<typeof recommendRandomRecipe>,
): RecommendationResult | null {
  if (!result) return null;
  const item = items.find((candidate) => candidate.id === result.recipeId);
  if (!item) return null;
  return {
    item,
    matchedIngredientIds: result.matchedIngredientIds,
    reason: result.reason,
  };
}

export function recommendRandom(
  items: readonly RecipeCatalogItem[],
  random: () => number = Math.random,
): RecommendationResult | null {
  return mapResult(items, recommendRandomRecipe(candidates(items), random));
}

export function recommendFromPantry(
  items: readonly RecipeCatalogItem[],
  pantryIngredients: readonly PantryIngredient[],
  today: string,
  random: () => number = Math.random,
): RecommendationResult | null {
  return mapResult(
    items,
    recommendRecipeFromPantry(candidates(items), pantryIngredients, today, random),
  );
}
