import { describe, expect, it } from "vitest";
import { buildShoppingList } from "./shopping-list";

describe("shopping list", () => {
  it("groups recipe ingredients and matches confirmed pantry stock", () => {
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
        {
          recipeId: "salad",
          title: "番茄沙拉",
          servings: 2,
          ingredients: [{ name: "樱桃番茄", amount: "200 g" }],
        },
      ],
      [
        {
          ingredientId: "tomato-id",
          names: ["番茄", "Tomato", "樱桃番茄"],
          stocks: [{ quantity: 2, unit: "个" }],
        },
      ],
    );

    expect(list.recipes).toBe(2);
    expect(list.buyItems).toHaveLength(1);
    expect(list.buyItems[0]).toMatchObject({ name: "罗勒" });
    expect(list.pantryItems).toHaveLength(1);
    expect(list.pantryItems[0]).toMatchObject({
      pantryIngredientId: "tomato-id",
      pantryStocks: [{ quantity: 2, unit: "个" }],
    });
    expect(list.pantryItems[0]?.requirements).toHaveLength(2);
  });

  it("keeps optional-only ingredients out of the purchase list", () => {
    const list = buildShoppingList(
      [
        {
          recipeId: "soup",
          title: "蔬菜汤",
          servings: 2,
          ingredients: [
            { name: "胡萝卜", amount: "2 根" },
            { name: "香菜", amount: "适量", optional: true },
          ],
        },
      ],
      [],
    );

    expect(list.buyItems.map((item) => item.name)).toEqual(["胡萝卜"]);
    expect(list.optionalItems.map((item) => item.name)).toEqual(["香菜"]);
  });
});
