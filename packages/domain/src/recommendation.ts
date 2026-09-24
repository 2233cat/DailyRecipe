export interface RecipeRecommendationCandidate {
  recipeId: string;
  ingredientNames: string[];
}

export interface PantryRecommendationIngredient {
  ingredientId: string;
  names: string[];
  expiresOn: string;
}

export interface RecipeRecommendation {
  recipeId: string;
  score: number;
  matchedIngredientIds: string[];
  reason: "pantry_matches" | "no_pantry_matches" | "random";
}

const DAY_IN_MS = 24 * 60 * 60 * 1000;

function normalizeIngredientName(value: string) {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[\s·,，.。()（）\-_/]/g, "");
}

function matchesIngredient(
  recipeIngredient: string,
  pantryIngredient: PantryRecommendationIngredient,
) {
  const recipeName = normalizeIngredientName(recipeIngredient);
  if (recipeName.length < 2) return false;

  return pantryIngredient.names.some((name) => {
    const pantryName = normalizeIngredientName(name);
    return (
      pantryName.length >= 2 &&
      (recipeName === pantryName ||
        recipeName.includes(pantryName) ||
        pantryName.includes(recipeName))
    );
  });
}

function expiryWeight(expiresOn: string, today: string) {
  const days = Math.round(
    (Date.parse(`${expiresOn}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_IN_MS,
  );
  if (days <= 0) return 2;
  if (days <= 2) return 1.5;
  if (days <= 3) return 1;
  if (days <= 7) return 0.5;
  return 0.25;
}

function pick<T>(items: readonly T[], random: () => number) {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))]!;
}

export function recommendRandomRecipe(
  candidates: readonly RecipeRecommendationCandidate[],
  random: () => number = Math.random,
): RecipeRecommendation | null {
  if (candidates.length === 0) return null;
  return {
    recipeId: pick(candidates, random).recipeId,
    score: 0,
    matchedIngredientIds: [],
    reason: "random",
  };
}

export function recommendRecipeFromPantry(
  candidates: readonly RecipeRecommendationCandidate[],
  pantryIngredients: readonly PantryRecommendationIngredient[],
  today: string,
  random: () => number = Math.random,
): RecipeRecommendation | null {
  if (candidates.length === 0) return null;
  if (pantryIngredients.length === 0) return recommendRandomRecipe(candidates, random);

  const ranked = candidates.map((candidate) => {
    const matched = pantryIngredients.filter((pantryIngredient) =>
      candidate.ingredientNames.some((ingredientName) =>
        matchesIngredient(ingredientName, pantryIngredient),
      ),
    );
    const score = matched.reduce(
      (total, ingredient) => total + 1 + expiryWeight(ingredient.expiresOn, today),
      0,
    );
    return { candidate, matched, score };
  });
  const bestScore = Math.max(...ranked.map(({ score }) => score));

  if (bestScore === 0) {
    const fallback = recommendRandomRecipe(candidates, random);
    return fallback ? { ...fallback, reason: "no_pantry_matches" } : null;
  }

  const best = ranked.filter(({ score }) => score === bestScore);
  const chosen = pick(best, random);
  return {
    recipeId: chosen.candidate.recipeId,
    score: chosen.score,
    matchedIngredientIds: chosen.matched.map((ingredient) => ingredient.ingredientId),
    reason: "pantry_matches",
  };
}
