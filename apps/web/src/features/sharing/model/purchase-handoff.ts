import type { Locale, ShoppingList, ShoppingListEntry } from "@cookcook/domain";

export type PurchaseHandoffStatus = "buy" | "pantry" | "optional";

export interface PurchaseHandoffItem {
  name: string;
  status: PurchaseHandoffStatus;
  checked: boolean;
  requirements: ShoppingList["buyItems"][number]["requirements"];
  pantryStocks: ShoppingList["buyItems"][number]["pantryStocks"];
}

export interface PurchaseHandoffPayload {
  schema: "cookcook.purchase-list/v1";
  generatedAt: string;
  recipes: string[];
  items: PurchaseHandoffItem[];
}

function handoffItem(
  entry: ShoppingListEntry,
  status: PurchaseHandoffStatus,
  checkedKeys: ReadonlySet<string>,
): PurchaseHandoffItem {
  return {
    name: entry.name,
    status,
    checked: checkedKeys.has(entry.key),
    requirements: entry.requirements,
    pantryStocks: entry.pantryStocks,
  };
}

export function createPurchaseHandoff(
  list: ShoppingList,
  checkedKeys: ReadonlySet<string> = new Set(),
  generatedAt = new Date().toISOString(),
): PurchaseHandoffPayload {
  return {
    schema: "cookcook.purchase-list/v1",
    generatedAt,
    recipes: list.recipeTitles,
    items: [
      ...list.buyItems.map((entry) => handoffItem(entry, "buy", checkedKeys)),
      ...list.pantryItems.map((entry) => handoffItem(entry, "pantry", checkedKeys)),
      ...list.optionalItems.map((entry) => handoffItem(entry, "optional", checkedKeys)),
    ],
  };
}

function requirementText(entry: ShoppingListEntry) {
  return entry.requirements
    .map((requirement) => `${requirement.recipeTitle} ${requirement.amount}`)
    .join("; ");
}

function stockText(entry: ShoppingListEntry) {
  return entry.pantryStocks.map((stock) => `${stock.quantity} ${stock.unit}`).join("; ");
}

function section(title: string, entries: ShoppingListEntry[], checkedKeys: ReadonlySet<string>) {
  if (entries.length === 0) return [];
  return [
    title,
    ...entries.map((entry) => {
      const checked = checkedKeys.has(entry.key) ? "x" : " ";
      const stock = stockText(entry);
      return `- [${checked}] ${entry.name} · ${requirementText(entry)}${stock ? ` · ${stock}` : ""}`;
    }),
    "",
  ];
}

export function shoppingListToText(
  list: ShoppingList,
  locale: Locale,
  checkedKeys: ReadonlySet<string> = new Set(),
) {
  const copy =
    locale === "en"
      ? {
          title: "CookCook shopping list",
          recipes: "Recipes",
          buy: "To buy",
          pantry: "Already in pantry",
          optional: "Optional",
        }
      : {
          title: "CookCook 采购清单",
          recipes: "菜谱",
          buy: "待购买",
          pantry: "冰箱已有",
          optional: "可选食材",
        };

  return [
    copy.title,
    `${copy.recipes}: ${list.recipeTitles.join(" / ")}`,
    "",
    ...section(copy.buy, list.buyItems, checkedKeys),
    ...section(copy.pantry, list.pantryItems, checkedKeys),
    ...section(copy.optional, list.optionalItems, checkedKeys),
    "CookCook",
  ]
    .join("\n")
    .trim();
}

export function shoppingListToJson(
  list: ShoppingList,
  checkedKeys: ReadonlySet<string> = new Set(),
) {
  return JSON.stringify(createPurchaseHandoff(list, checkedKeys), null, 2);
}
