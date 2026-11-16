import { sampleRecipeCatalog, type Locale, type RecipeCatalogItem } from "@cookcook/domain";
import { getSupabaseClient, isSupabaseConfigured } from "../../../lib/supabase";
import { mapRecipeCatalogRow, type RecipeCatalogRow } from "./recipe-catalog-mapper";

const recipeCatalogSelect = `
  id,
  number,
  tags,
  time_minutes,
  servings,
  collection,
  image_url,
  cuisine,
  dish_type,
  difficulty,
  recipe_translations(locale, title, subtitle, description, ingredient_lines, step_lines, status),
  recipe_ingredients(id, name, amount, unit, raw_text, is_optional, position),
  recipe_steps(id, step_order, instruction)
`;

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function localizeSampleCatalog(locale: Locale) {
  if (locale === "zh-CN") return sampleRecipeCatalog;
  return sampleRecipeCatalog.map((item) => ({
    ...item,
    card: {
      ...item.card,
      title: item.card.englishTitle,
      englishTitle: item.card.title,
    },
  }));
}

export interface RecipeCatalogQuery {
  search?: string;
  cuisine?: string;
  dishType?: string;
  difficulty?: "easy" | "medium" | "hard";
  maxTime?: number | null;
  cursor?: string | null;
  limit?: number;
}

export interface RecipeCatalogPage {
  items: RecipeCatalogItem[];
  nextCursor: string | null;
  hasMore: boolean;
}

async function getCatalogClient() {
  if (!isSupabaseConfigured()) return null;
  return getSupabaseClient();
}

function localRecipePage(
  query: RecipeCatalogQuery = {},
  locale: Locale = "zh-CN",
): RecipeCatalogPage {
  const search = query.search?.trim().toLocaleLowerCase() ?? "";
  const limit = Math.max(1, Math.min(query.limit ?? 20, 50));
  const items = localizeSampleCatalog(locale)
    .filter((item) => {
      const searchMatches =
        !search ||
        [
          item.card.title,
          item.card.englishTitle,
          item.card.subtitle,
          item.description,
          ...item.card.tags,
          ...item.card.ingredients.map((ingredient) => ingredient.name),
        ]
          .join(" ")
          .toLocaleLowerCase()
          .includes(search);
      return (
        searchMatches &&
        (!query.cuisine || item.cuisine === query.cuisine) &&
        (!query.dishType || item.dishType === query.dishType) &&
        (!query.difficulty || item.difficulty === query.difficulty) &&
        (query.maxTime === null ||
          query.maxTime === undefined ||
          (item.timeMinutes ?? Number.POSITIVE_INFINITY) <= query.maxTime)
      );
    })
    .sort((a, b) => a.card.number.localeCompare(b.card.number));
  const cursorIndex = query.cursor
    ? items.findIndex((item) => item.card.number === query.cursor)
    : -1;
  const start = cursorIndex >= 0 ? cursorIndex + 1 : 0;
  const page = items.slice(start, start + limit);

  return {
    items: page,
    nextCursor: page.at(-1)?.card.number ?? null,
    hasMore: start + page.length < items.length,
  };
}

export async function queryRecipeCatalog(
  query: RecipeCatalogQuery = {},
  locale: Locale = "zh-CN",
): Promise<RecipeCatalogPage> {
  const client = await getCatalogClient();
  if (!client) return localRecipePage(query, locale);

  const { data, error } = await client.rpc("search_recipe_catalog", {
    p_locale: locale,
    p_search: query.search?.trim() ?? "",
    p_cuisine: query.cuisine ?? "",
    p_dish_type: query.dishType ?? "",
    p_difficulty: query.difficulty ?? "",
    p_max_time: query.maxTime ?? null,
    p_cursor: query.cursor ?? null,
    p_limit: Math.max(1, Math.min(query.limit ?? 20, 50)),
  });

  if (error) throw error;
  const page = data as unknown as {
    items: RecipeCatalogRow[];
    nextCursor: string | null;
    hasMore: boolean;
  };
  return {
    items: (page.items ?? []).map((row) => mapRecipeCatalogRow(row, locale)),
    nextCursor: page.nextCursor ?? null,
    hasMore: Boolean(page.hasMore),
  };
}

export async function listRecipesByIds(
  recipeIds: readonly string[],
  locale: Locale = "zh-CN",
): Promise<RecipeCatalogItem[]> {
  if (recipeIds.length === 0) return [];

  const client = await getCatalogClient();
  if (!client) {
    return localizeSampleCatalog(locale).filter((item) => recipeIds.includes(item.id));
  }

  const { data, error } = await client
    .from("recipes")
    .select(recipeCatalogSelect)
    .in("id", recipeIds)
    .eq("status", "published");

  if (error) throw error;
  return ((data ?? []) as unknown as RecipeCatalogRow[]).map((row) =>
    mapRecipeCatalogRow(row, locale),
  );
}

async function getAuthenticatedClient() {
  if (!isSupabaseConfigured()) return null;

  const client = await getSupabaseClient();
  const {
    data: { session },
  } = await client.auth.getSession();

  return session ? client : null;
}

export async function getRecipe(
  recipeId: string,
  locale: Locale = "zh-CN",
): Promise<RecipeCatalogItem | null> {
  const localRecipe = localizeSampleCatalog(locale).find((item) => item.id === recipeId) ?? null;

  if (!isUuid(recipeId)) return localRecipe;

  const client = await getCatalogClient();
  if (!client) return localRecipe;

  const { data, error } = await client
    .from("recipes")
    .select(recipeCatalogSelect)
    .eq("id", recipeId)
    .maybeSingle();

  if (error) throw error;
  return data ? mapRecipeCatalogRow(data as unknown as RecipeCatalogRow, locale) : null;
}

export async function listFavoriteRecipeIds(): Promise<string[]> {
  const client = await getAuthenticatedClient();
  if (!client) return [];

  const { data, error } = await client
    .from("user_recipe_states")
    .select("recipe_id")
    .eq("is_favorite", true);

  if (error) throw error;
  return (data ?? []).map((row) => row.recipe_id);
}

export async function setRecipeFavorite(recipeId: string, favorite: boolean): Promise<void> {
  if (!isUuid(recipeId)) {
    throw new Error("Recipe id must be a UUID to persist a favorite.");
  }

  const client = await getAuthenticatedClient();
  if (!client) throw new Error("Authentication is required to favorite a recipe.");

  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) throw new Error("Authentication is required to favorite a recipe.");

  const { error } = await client.from("user_recipe_states").upsert(
    {
      user_id: user.id,
      recipe_id: recipeId,
      is_favorite: favorite,
    },
    { onConflict: "user_id,recipe_id" },
  );

  if (error) throw error;
}

export function isXiaohongshuRecipeUrl(value: string) {
  try {
    const url = new URL(value.trim());
    const host = url.hostname.toLowerCase();
    return (
      ["http:", "https:"].includes(url.protocol) &&
      (host === "xiaohongshu.com" ||
        host.endsWith(".xiaohongshu.com") ||
        host === "xhslink.com" ||
        host.endsWith(".xhslink.com"))
    );
  } catch {
    return false;
  }
}

export interface ImportedRecipeResult {
  recipeId: string;
  title: string;
}

export async function importRecipeFromXiaohongshu(
  sourceUrl: string,
): Promise<ImportedRecipeResult> {
  if (!isXiaohongshuRecipeUrl(sourceUrl)) {
    throw new Error("请粘贴有效的小红书或 xhslink.com 链接。");
  }

  const client = await getAuthenticatedClient();
  if (!client) throw new Error("请先登录后再添加食谱。");

  const { data, error } = await client.functions.invoke("import-xiaohongshu-recipe", {
    body: { url: sourceUrl.trim() },
  });

  if (error) {
    let message = error.message;
    const context = "context" in error ? error.context : null;
    if (context instanceof Response) {
      try {
        const payload = (await context.clone().json()) as { error?: string };
        if (payload.error) message = payload.error;
      } catch {
        // Keep the FunctionsHttpError message when the response body is not JSON.
      }
    }
    throw new Error(message);
  }

  const result = data as Partial<ImportedRecipeResult> & { error?: string };
  if (result?.error) throw new Error(result.error);
  if (typeof result?.recipeId !== "string") {
    throw new Error("食谱识别完成，但没有返回新食谱。");
  }
  return {
    recipeId: result.recipeId,
    title: typeof result.title === "string" ? result.title : "新食谱",
  };
}
