import { ingredientNamesMatch, normalizeIngredientName } from "./ingredient-matching";

export interface ShoppingListRecipeIngredient {
  name: string;
  amount?: string;
  optional?: boolean;
}

export interface ShoppingListRecipe {
  recipeId: string;
  title: string;
  servings: number;
  ingredients: readonly ShoppingListRecipeIngredient[];
}

export interface ShoppingListPantryStock {
  quantity: number;
  unit: string;
}

export interface ShoppingListPantryItem {
  ingredientId: string;
  names: readonly string[];
  stocks?: readonly ShoppingListPantryStock[];
}

export interface ShoppingListRequirement {
  recipeId: string;
  recipeTitle: string;
  amount: string;
  optional: boolean;
}

export interface ShoppingListEntry {
  key: string;
  name: string;
  pantryIngredientId: string | null;
  pantryStocks: ShoppingListPantryStock[];
  requirements: ShoppingListRequirement[];
}

export interface ShoppingList {
  recipes: number;
  recipeTitles: string[];
  buyItems: ShoppingListEntry[];
  pantryItems: ShoppingListEntry[];
  optionalItems: ShoppingListEntry[];
}

function amountLabel(amount: string | undefined) {
  return amount?.trim() || "适量";
}

function findPantryMatch(ingredientName: string, pantryItems: readonly ShoppingListPantryItem[]) {
  return (
    pantryItems.find((pantryItem) =>
      pantryItem.names.some((name) => ingredientNamesMatch(ingredientName, name)),
    ) ?? null
  );
}

export function buildShoppingList(
  recipes: readonly ShoppingListRecipe[],
  pantryItems: readonly ShoppingListPantryItem[],
): ShoppingList {
  const entries = new Map<string, ShoppingListEntry>();

  for (const recipe of recipes) {
    for (const ingredient of recipe.ingredients) {
      const name = ingredient.name.trim();
      if (!name) continue;

      const pantryMatch = findPantryMatch(name, pantryItems);
      const key = pantryMatch
        ? `pantry:${pantryMatch.ingredientId}`
        : `name:${normalizeIngredientName(name)}`;
      const optional = Boolean(ingredient.optional);
      const existing = entries.get(key);
      const requirement = {
        recipeId: recipe.recipeId,
        recipeTitle: recipe.title,
        amount: amountLabel(ingredient.amount),
        optional,
      } satisfies ShoppingListRequirement;

      if (existing) {
        existing.requirements.push(requirement);
        continue;
      }

      entries.set(key, {
        key,
        name,
        pantryIngredientId: pantryMatch?.ingredientId ?? null,
        pantryStocks: pantryMatch?.stocks ? [...pantryMatch.stocks] : [],
        requirements: [requirement],
      });
    }
  }

  const buyItems: ShoppingListEntry[] = [];
  const pantryMatchedItems: ShoppingListEntry[] = [];
  const optionalItems: ShoppingListEntry[] = [];

  for (const entry of entries.values()) {
    if (entry.requirements.every((requirement) => requirement.optional)) {
      optionalItems.push(entry);
    } else if (entry.pantryIngredientId) {
      pantryMatchedItems.push(entry);
    } else {
      buyItems.push(entry);
    }
  }

  return {
    recipes: recipes.length,
    recipeTitles: recipes.map((recipe) => recipe.title),
    buyItems,
    pantryItems: pantryMatchedItems,
    optionalItems,
  };
}
