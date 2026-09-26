import { buildShoppingList } from "@cookcook/domain";
import { describe, expect, it } from "vitest";
import { createPurchaseHandoff, shoppingListToJson, shoppingListToText } from "./purchase-handoff";

const list = buildShoppingList(
  [
    {
      recipeId: "pasta",
      title: "番茄意面",
      servings: 2,
      ingredients: [
        { name: "番茄", amount: "400 g" },
        { name: "罗勒", amount: "1 把" },
      ],
    },
  ],
  [
    {
      ingredientId: "tomato-id",
      names: ["番茄", "Tomato"],
      stocks: [{ quantity: 2, unit: "个" }],
    },
  ],
);

describe("purchase handoff", () => {
  it("creates a machine-readable list for a phone agent", () => {
    expect(createPurchaseHandoff(list, new Set(), "2026-09-26T00:00:00.000Z")).toEqual({
      schema: "cookcook.purchase-list/v1",
      generatedAt: "2026-09-26T00:00:00.000Z",
      recipes: ["番茄意面"],
      items: [
        {
          name: "罗勒",
          status: "buy",
          checked: false,
          requirements: [
            { recipeId: "pasta", recipeTitle: "番茄意面", amount: "1 把", optional: false },
          ],
          pantryStocks: [],
        },
        {
          name: "番茄",
          status: "pantry",
          checked: false,
          requirements: [
            { recipeId: "pasta", recipeTitle: "番茄意面", amount: "400 g", optional: false },
          ],
          pantryStocks: [{ quantity: 2, unit: "个" }],
        },
      ],
    });
  });

  it("formats text and JSON handoffs", () => {
    expect(shoppingListToText(list, "zh-CN")).toContain("- [ ] 罗勒 · 番茄意面 1 把");
    expect(JSON.parse(shoppingListToJson(list))).toMatchObject({
      schema: "cookcook.purchase-list/v1",
      recipes: ["番茄意面"],
    });
  });
});
