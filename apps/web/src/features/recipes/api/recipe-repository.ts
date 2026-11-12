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

async function getAuthenticatedClient() {
  if (!isSupabaseConfigured()) return null;

  const client = await getSupabaseClient();
  const {
    data: { session },
  } = await client.auth.getSession();

  return session ? client : null;
}

export async function listRecipes(locale: Locale = "zh-CN"): Promise<RecipeCatalogItem[]> {
  const client = await getAuthenticatedClient();
  if (!client) return localizeSampleCatalog(locale);

  const { data, error } = await client
    .from("recipes")
    .select(recipeCatalogSelect)
    .eq("status", "published")
    .order("number", { ascending: true });

  if (error) throw error;

  const items = ((data ?? []) as unknown as RecipeCatalogRow[]).map((row) =>
    mapRecipeCatalogRow(row, locale),
  );
  return items.length > 0 ? items : localizeSampleCatalog(locale);
}

export async function getRecipe(
  recipeId: string,
  locale: Locale = "zh-CN",
): Promise<RecipeCatalogItem | null> {
  const localRecipe = localizeSampleCatalog(locale).find((item) => item.id === recipeId) ?? null;

  if (!isUuid(recipeId)) return localRecipe;

  const client = await getAuthenticatedClient();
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
