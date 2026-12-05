import { describe, expect, it } from "vitest";
import { mapRecipeCatalogRow, type RecipeCatalogRow } from "./recipe-catalog-mapper";

const row: RecipeCatalogRow = {
  id: "30000000-0000-4000-8000-000000000001",
  number: "No. 07",
  tags: ["法式主菜", "高蛋白"],
  time_minutes: 30,
  servings: 2,
  collection: "CookCook · Private recipe collection",
  image_url: "https://example.com/liver.jpg",
  cuisine: "法式",
  dish_type: "主菜",
  difficulty: "medium",
  recipe_translations: [
    {
      locale: "zh-CN",
      title: "香煎牛肝",
      subtitle: "配无花果与黑莓",
      description: "牛肝外层焦香、内部柔嫩。",
      ingredient_lines: ["牛肝", "黄油"],
      step_lines: ["煎牛肝。", "装盘。"],
      status: "source",
    },
    {
      locale: "en",
      title: "Pan-Seared Liver",
      subtitle: "With Figs and Blackberries",
      description: "Crisp outside and tender inside.",
      ingredient_lines: ["Liver", "Butter"],
      step_lines: ["Sear the liver.", "Serve."],
      status: "reviewed",
    },
  ],
  recipe_ingredients: [
    {
      id: "ingredient-2",
      name: "黄油",
      amount: 20,
      unit: "g",
      raw_text: "黄油 20 g",
      is_optional: false,
      position: 1,
    },
    {
      id: "ingredient-1",
      name: "牛肝",
      amount: 200,
      unit: "g",
      raw_text: "牛肝 200 g",
      is_optional: false,
      position: 0,
    },
  ],
  recipe_steps: [
    {
      id: "step-2",
      step_order: 2,
      instruction: "装盘。",
    },
    {
      id: "step-1",
      step_order: 1,
      instruction: "煎牛肝。",
    },
  ],
};

describe("mapRecipeCatalogRow", () => {
  it("maps localized recipe content and preserves ingredient order", () => {
    expect(mapRecipeCatalogRow(row, "zh-CN")).toEqual({
      id: row.id,
      description: "牛肝外层焦香、内部柔嫩。",
      card: {
        number: "No. 07",
        title: "香煎牛肝",
        subtitle: "配无花果与黑莓",
        englishTitle: "Pan-Seared Liver",
        imageUrl: "https://example.com/liver.jpg",
        tags: ["法式主菜", "高蛋白"],
        ingredients: [
          { name: "牛肝", amount: "200 g" },
          { name: "黄油", amount: "20 g" },
        ],
        steps: ["煎牛肝。", "装盘。"],
        time: "30 MIN",
        serves: 2,
        collection: "CookCook · Private recipe collection",
      },
      translationStatus: "source",
      timeMinutes: 30,
      difficulty: "medium",
      cuisine: "法式",
      dishType: "主菜",
    });
  });

  it("uses the English translation as the primary card when requested", () => {
    const item = mapRecipeCatalogRow(row, "en");

    expect(item.card.title).toBe("Pan-Seared Liver");
    expect(item.card.englishTitle).toBe("香煎牛肝");
    expect(item.card.ingredients[0]?.name).toBe("Liver");
  });

  it("does not append raw step instructions after a cleaned translation", () => {
    const shortTranslationRow: RecipeCatalogRow = {
      ...row,
      recipe_translations: row.recipe_translations.map((translation) =>
        translation.locale === "zh-CN"
          ? {
              ...translation,
              step_lines: ["煎牛肝。"],
            }
          : translation,
      ),
      recipe_steps: [
        { id: "step-1", step_order: 1, instruction: "煎牛肝。" },
        { id: "step-2", step_order: 2, instruction: "成品图" },
      ],
    };

    expect(mapRecipeCatalogRow(shortTranslationRow, "zh-CN").card.steps).toEqual(["煎牛肝。"]);
  });
});
