import { ingredientNamesMatch } from "./ingredient-matching";

export interface RecipeRecommendationCandidate {
  recipeId: string;
  ingredientNames: string[];
  tags?: string[];
  searchableText?: string;
}

export interface RecommendationPreferences {
  tastePreferences: string[];
  dietaryRestrictions: string[];
  fatLossMode: boolean;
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

function matchesIngredient(
  recipeIngredient: string,
  pantryIngredient: PantryRecommendationIngredient,
) {
  return pantryIngredient.names.some((name) => ingredientNamesMatch(recipeIngredient, name));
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

function normalized(value: string) {
  return value.normalize("NFKC").toLocaleLowerCase();
}

function candidateText(candidate: RecipeRecommendationCandidate) {
  return normalized(
    [candidate.searchableText, ...candidate.ingredientNames, ...(candidate.tags ?? [])]
      .filter(Boolean)
      .join(" "),
  );
}

function profileAdjustment(
  candidate: RecipeRecommendationCandidate,
  preferences?: RecommendationPreferences,
) {
  if (!preferences) return 0;
  const text = candidateText(candidate);
  let adjustment = 0;

  for (const taste of preferences.tastePreferences) {
    const term = normalized(taste.trim());
    if (term && text.includes(term)) adjustment += 1.5;
  }

  if (preferences.fatLossMode) {
    const positiveTerms = ["低脂", "减脂", "清淡", "蒸", "汤", "沙拉", "蔬菜", "高蛋白"];
    const negativeTerms = ["油炸", "炸", "糖醋", "红烧", "甜", "奶油", "酥"];
    adjustment += positiveTerms.filter((term) => text.includes(term)).length * 0.8;
    adjustment -= negativeTerms.filter((term) => text.includes(term)).length * 0.6;
  }

  return adjustment;
}

function violatesRestrictions(
  candidate: RecipeRecommendationCandidate,
  preferences?: RecommendationPreferences,
) {
  if (!preferences?.dietaryRestrictions.length) return false;
  const text = candidateText(candidate);
  return preferences.dietaryRestrictions.some((restriction) => {
    const term = normalized(restriction.trim());
    return term.length > 0 && text.includes(term);
  });
}

export function recommendRandomRecipe(
  candidates: readonly RecipeRecommendationCandidate[],
  random: () => number = Math.random,
  preferences?: RecommendationPreferences,
): RecipeRecommendation | null {
  const eligible = candidates.filter((candidate) => !violatesRestrictions(candidate, preferences));
  if (eligible.length === 0) return null;
  const ranked = eligible.map((candidate) => ({
    candidate,
    score: profileAdjustment(candidate, preferences),
  }));
  const bestScore = Math.max(...ranked.map(({ score }) => score));
  const best = ranked.filter(({ score }) => score === bestScore).map(({ candidate }) => candidate);
  return {
    recipeId: pick(best, random).recipeId,
    score: bestScore,
    matchedIngredientIds: [],
    reason: "random",
  };
}

export function recommendRecipeFromPantry(
  candidates: readonly RecipeRecommendationCandidate[],
  pantryIngredients: readonly PantryRecommendationIngredient[],
  today: string,
  random: () => number = Math.random,
  preferences?: RecommendationPreferences,
): RecipeRecommendation | null {
  if (candidates.length === 0) return null;
  const eligible = candidates.filter((candidate) => !violatesRestrictions(candidate, preferences));
  if (eligible.length === 0) return null;
  if (pantryIngredients.length === 0) return recommendRandomRecipe(eligible, random, preferences);

  const ranked = eligible.map((candidate) => {
    const matched = pantryIngredients.filter((pantryIngredient) =>
      candidate.ingredientNames.some((ingredientName) =>
        matchesIngredient(ingredientName, pantryIngredient),
      ),
    );
    const score =
      matched.reduce(
        (total, ingredient) => total + 1 + expiryWeight(ingredient.expiresOn, today),
        0,
      ) + profileAdjustment(candidate, preferences);
    return { candidate, matched, score };
  });
  const bestScore = Math.max(...ranked.map(({ score }) => score));

  if (bestScore === 0) {
    const fallback = recommendRandomRecipe(eligible, random, preferences);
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
