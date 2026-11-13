import { describe, expect, it } from "vitest";
import {
  recommendRandomRecipe,
  recommendRecipeFromPantry,
  type RecipeRecommendationCandidate,
} from "./recommendation";

const candidates: RecipeRecommendationCandidate[] = [
  { recipeId: "liver", ingredientNames: ["牛肝", "黄油", "无花果"], tags: ["高蛋白"] },
  { recipeId: "salmon", ingredientNames: ["三文鱼", "白味噌", "芦笋"], tags: ["高蛋白"] },
  { recipeId: "pasta", ingredientNames: ["意面", "番茄", "罗勒"], tags: ["清淡", "蔬菜"] },
];

describe("recipe recommendations", () => {
  it("draws a deterministic random recipe with an injected random source", () => {
    expect(recommendRandomRecipe(candidates, () => 0.5)).toMatchObject({
      recipeId: "salmon",
      reason: "random",
    });
  });

  it("prefers recipes that match confirmed pantry ingredients", () => {
    expect(
      recommendRecipeFromPantry(
        candidates,
        [
          {
            ingredientId: "30000000-0000-4000-8000-000000000001",
            names: ["三文鱼", "Salmon"],
            expiresOn: "2026-09-25",
          },
          {
            ingredientId: "30000000-0000-4000-8000-000000000002",
            names: ["芦笋", "Asparagus"],
            expiresOn: "2026-10-02",
          },
        ],
        "2026-09-23",
        () => 0,
      ),
    ).toMatchObject({
      recipeId: "salmon",
      matchedIngredientIds: [
        "30000000-0000-4000-8000-000000000001",
        "30000000-0000-4000-8000-000000000002",
      ],
      reason: "pantry_matches",
    });
  });

  it("falls back to random when the pantry has no matching ingredients", () => {
    expect(
      recommendRecipeFromPantry(
        candidates,
        [
          {
            ingredientId: "30000000-0000-4000-8000-000000000003",
            names: ["牛奶", "Milk"],
            expiresOn: "2026-09-24",
          },
        ],
        "2026-09-23",
        () => 0,
      ),
    ).toMatchObject({
      recipeId: "liver",
      reason: "no_pantry_matches",
    });
  });

  it("excludes recipes that conflict with dietary restrictions", () => {
    expect(
      recommendRandomRecipe(candidates, () => 0, {
        tastePreferences: [],
        dietaryRestrictions: ["三文鱼"],
        fatLossMode: false,
      }),
    ).toMatchObject({
      recipeId: "liver",
    });
  });

  it("prioritizes taste and fat-loss friendly recipes", () => {
    expect(
      recommendRandomRecipe(candidates, () => 0, {
        tastePreferences: ["番茄"],
        dietaryRestrictions: [],
        fatLossMode: true,
      }),
    ).toMatchObject({
      recipeId: "pasta",
    });
  });
});
