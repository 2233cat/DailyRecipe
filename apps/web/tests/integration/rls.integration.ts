import { recommendRecipeFromPantry } from "@cookcook/domain";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const supabaseUrl = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
const anonKey =
  process.env.SUPABASE_ANON_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0";
const serviceRoleKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const userAClient = createClient(supabaseUrl, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const userBClient = createClient(supabaseUrl, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

interface TestUser {
  id: string;
  email: string;
}

let userA: TestUser | null = null;
let userB: TestUser | null = null;

async function createUser(label: string): Promise<TestUser> {
  const email = `rls-${label}-${crypto.randomUUID()}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    password: "CookCookTest123!",
  });

  if (error || !data.user) {
    throw new Error(error?.message ?? `Failed to create ${label} user`);
  }

  return { id: data.user.id, email };
}

async function signIn(client: typeof userAClient, user: TestUser) {
  const { error } = await client.auth.signInWithPassword({
    email: user.email,
    password: "CookCookTest123!",
  });

  if (error) throw error;
}

describe("Supabase RLS", () => {
  beforeAll(async () => {
    userA = await createUser("a");
    userB = await createUser("b");
    await signIn(userAClient, userA);
    await signIn(userBClient, userB);
  });

  afterAll(async () => {
    const userIds = [userA?.id, userB?.id].filter((id): id is string => Boolean(id));
    for (const userId of userIds) {
      await admin.auth.admin.deleteUser(userId);
    }
  });

  it("isolates pantry lots and private recipes between two users", async () => {
    if (!userA || !userB) throw new Error("Test users were not created");

    const { data: ingredient, error: ingredientError } = await admin
      .from("ingredients")
      .select("id")
      .eq("name_en", "Milk")
      .single();
    expect(ingredientError).toBeNull();
    expect(ingredient).not.toBeNull();

    const { data: pantryLot, error: pantryInsertError } = await userAClient
      .from("pantry_lots")
      .insert({
        actual_expiry_date: "2026-10-02",
        expiry_date_type: "best_before",
        expiry_source: "printed",
        ingredient_id: ingredient!.id,
        purchased_on: "2026-09-21",
        quantity: 1,
        storage_method: "refrigerated",
        unit: "carton",
        user_id: userA.id,
      })
      .select("id")
      .single();
    expect(pantryInsertError).toBeNull();
    expect(pantryLot).not.toBeNull();

    const { data: ownLot, error: ownLotError } = await userAClient
      .from("pantry_lots")
      .select("id")
      .eq("id", pantryLot!.id);
    expect(ownLotError).toBeNull();
    expect(ownLot).toHaveLength(1);

    const { data: leakedLot, error: leakedLotError } = await userBClient
      .from("pantry_lots")
      .select("id")
      .eq("id", pantryLot!.id);
    expect(leakedLotError).toBeNull();
    expect(leakedLot).toEqual([]);

    const { data: updatedByOtherUser, error: updateError } = await userBClient
      .from("pantry_lots")
      .update({ notes: "not allowed" })
      .eq("id", pantryLot!.id)
      .select("id");
    expect(updateError).toBeNull();
    expect(updatedByOtherUser).toEqual([]);

    const { data: privateRecipe, error: recipeInsertError } = await userAClient
      .from("recipes")
      .insert({
        collection: "RLS integration",
        number: `RLS-${crypto.randomUUID()}`,
        owner_id: userA.id,
        servings: 1,
        source_locale: "zh-CN",
        status: "draft",
        time_minutes: 10,
        visibility: "private",
      })
      .select("id")
      .single();
    expect(recipeInsertError).toBeNull();
    expect(privateRecipe).not.toBeNull();

    const { data: leakedRecipe, error: leakedRecipeError } = await userBClient
      .from("recipes")
      .select("id")
      .eq("id", privateRecipe!.id);
    expect(leakedRecipeError).toBeNull();
    expect(leakedRecipe).toEqual([]);

    const { error: forgedOwnerError } = await userBClient.from("recipes").insert({
      collection: "Forged owner",
      number: `RLS-FORGED-${crypto.randomUUID()}`,
      owner_id: userA.id,
      servings: 1,
      source_locale: "en",
      status: "draft",
      time_minutes: 5,
      visibility: "private",
    });
    expect(forgedOwnerError).not.toBeNull();
  });

  it("reads the seeded recipe catalog and persists favorites per user", async () => {
    if (!userA || !userB) throw new Error("Test users were not created");

    const { data: seededRecipe, error: recipeError } = await userAClient
      .from("recipes")
      .select(
        "id, number, recipe_translations(locale, title), recipe_ingredients(id, name), recipe_steps(id, instruction)",
      )
      .eq("id", "30000000-0000-4000-8000-000000000001")
      .single();

    expect(recipeError).toBeNull();
    expect(seededRecipe).not.toBeNull();
    expect(seededRecipe.recipe_translations).toHaveLength(2);
    expect(seededRecipe.recipe_ingredients.length).toBeGreaterThan(0);
    expect(seededRecipe.recipe_steps.length).toBeGreaterThan(0);

    const recipeId = seededRecipe.id;
    const { error: favoriteError } = await userAClient.from("user_recipe_states").upsert(
      {
        user_id: userA.id,
        recipe_id: recipeId,
        is_favorite: true,
      },
      { onConflict: "user_id,recipe_id" },
    );
    expect(favoriteError).toBeNull();

    const { data: userAFavorites, error: userAFavoriteError } = await userAClient
      .from("user_recipe_states")
      .select("recipe_id")
      .eq("is_favorite", true);
    expect(userAFavoriteError).toBeNull();
    expect(userAFavorites).toContainEqual({ recipe_id: recipeId });

    const { data: userBFavorites, error: userBFavoriteError } = await userBClient
      .from("user_recipe_states")
      .select("recipe_id")
      .eq("recipe_id", recipeId);
    expect(userBFavoriteError).toBeNull();
    expect(userBFavorites).toEqual([]);
  });

  it("creates a private imported recipe and returns it only to its owner", async () => {
    if (!userA) throw new Error("Test user A was not created");

    const title = `小红书集成食谱-${crypto.randomUUID().slice(0, 8)}`;
    const { data: recipeId, error: importError } = await userAClient.rpc("create_imported_recipe", {
      p_payload: {
        title,
        subtitle: "集成测试",
        description: "从小红书链接导入的私人食谱。",
        tags: ["小红书", "私人食谱"],
        timeMinutes: 25,
        servings: 2,
        cuisine: "中餐",
        dishType: "主菜",
        difficulty: "easy",
        sourceUrl: "https://www.xiaohongshu.com/explore/integration",
        attribution: "小红书用户笔记",
        ingredients: [
          { name: "茄子", amount: "2 根" },
          { name: "蒜末", amount: "1 勺" },
        ],
        steps: ["茄子切段。", "炒香蒜末后加入茄子。"],
      },
    });
    expect(importError).toBeNull();
    expect(recipeId).toEqual(expect.any(String));

    const ownerResult = await userAClient.rpc("search_recipe_catalog", {
      p_search: title,
      p_limit: 10,
    });
    expect(ownerResult.error).toBeNull();
    const ownerPage = ownerResult.data as {
      items: Array<{ id: string; recipe_ingredients: unknown[]; recipe_steps: unknown[] }>;
    };
    expect(ownerPage.items).toHaveLength(1);
    expect(ownerPage.items[0]?.id).toBe(recipeId);
    expect(ownerPage.items[0]?.recipe_ingredients).toHaveLength(2);
    expect(ownerPage.items[0]?.recipe_steps).toHaveLength(2);

    const otherUserResult = await userBClient.rpc("search_recipe_catalog", {
      p_search: title,
      p_limit: 10,
    });
    expect(otherUserResult.error).toBeNull();
    expect((otherUserResult.data as { items: unknown[] }).items).toEqual([]);
  });

  it("recommends a recipe from confirmed pantry lots", async () => {
    if (!userA) throw new Error("Test user A was not created");

    const { data: ingredients, error: ingredientError } = await admin
      .from("ingredients")
      .select("id, name_en")
      .in("name_en", ["Firm tofu"]);
    expect(ingredientError).toBeNull();
    expect(ingredients).toHaveLength(1);

    const { error: pantryError } = await userAClient.from("pantry_lots").insert({
      actual_expiry_date: "2026-10-02",
      expiry_date_type: "use_by",
      expiry_source: "user",
      ingredient_id: ingredients![0]!.id,
      purchased_on: "2026-09-23",
      quantity: 1,
      storage_method: "refrigerated",
      unit: "pack",
      user_id: userA.id,
    });
    expect(pantryError).toBeNull();

    const { data: pantryRows, error: pantryReadError } = await userAClient
      .from("pantry_lots")
      .select("ingredient_id, actual_expiry_date, ingredients(name_zh, name_en, aliases)")
      .gte("actual_expiry_date", "2026-09-23");
    expect(pantryReadError).toBeNull();
    expect(pantryRows?.length).toBeGreaterThan(0);

    const { data: recipes, error: recipeError } = await userAClient
      .from("recipes")
      .select("id, number, recipe_translations(locale, ingredient_lines)")
      .eq("status", "published");
    expect(recipeError).toBeNull();

    const candidates = (recipes ?? []).map((recipe) => {
      const translations = recipe.recipe_translations as Array<{
        locale: string;
        ingredient_lines: string[];
      }>;
      return {
        recipeId: recipe.id,
        ingredientNames:
          translations.find((translation) => translation.locale === "zh-CN")?.ingredient_lines ??
          [],
      };
    });
    const pantryIngredients = (pantryRows ?? []).flatMap((row) => {
      const ingredient = Array.isArray(row.ingredients) ? row.ingredients[0] : row.ingredients;
      if (!ingredient) return [];
      return [
        {
          ingredientId: row.ingredient_id,
          expiresOn: row.actual_expiry_date,
          names: [ingredient.name_zh, ingredient.name_en, ...(ingredient.aliases ?? [])],
        },
      ];
    });

    const recommendation = recommendRecipeFromPantry(
      candidates,
      pantryIngredients,
      "2026-09-23",
      () => 0,
    );
    expect(recommendation?.reason).toBe("pantry_matches");

    const recommendedRecipe = recipes?.find((recipe) => recipe.id === recommendation?.recipeId);
    expect(recommendedRecipe?.number).toBe("No. 31");
  });

  it("processes due pantry reminders exactly once", async () => {
    if (!userA) throw new Error("Test user A was not created");

    const { data: ingredient, error: ingredientError } = await admin
      .from("ingredients")
      .select("id")
      .eq("name_en", "Milk")
      .single();
    expect(ingredientError).toBeNull();

    const { data: pantryLot, error: pantryError } = await userAClient
      .from("pantry_lots")
      .insert({
        actual_expiry_date: "2026-10-05",
        expiry_date_type: "best_before",
        expiry_source: "printed",
        ingredient_id: ingredient!.id,
        purchased_on: "2026-09-24",
        quantity: 1,
        storage_method: "refrigerated",
        unit: "carton",
        user_id: userA.id,
      })
      .select("id")
      .single();
    expect(pantryError).toBeNull();

    const idempotencyKey = `integration:${crypto.randomUUID()}`;
    const { error: jobError } = await userAClient.from("reminder_jobs").insert({
      idempotency_key: idempotencyKey,
      pantry_lot_id: pantryLot!.id,
      scheduled_for: "2026-09-20T01:00:00.000Z",
      status: "pending",
      user_id: userA.id,
    });
    expect(jobError).toBeNull();

    const { data: firstRun, error: firstRunError } = await userAClient.rpc("process_due_reminders");
    expect(firstRunError).toBeNull();
    expect(firstRun).toBe(1);

    const { data: secondRun, error: secondRunError } =
      await userAClient.rpc("process_due_reminders");
    expect(secondRunError).toBeNull();
    expect(secondRun).toBe(0);

    const { data: notifications, error: notificationError } = await userAClient
      .from("notifications")
      .select("id, idempotency_key")
      .eq("idempotency_key", `notification:${idempotencyKey}`);
    expect(notificationError).toBeNull();
    expect(notifications).toHaveLength(1);

    const { data: job, error: jobReadError } = await userAClient
      .from("reminder_jobs")
      .select("status, attempts")
      .eq("idempotency_key", idempotencyKey)
      .single();
    expect(jobReadError).toBeNull();
    expect(job).toMatchObject({ status: "sent", attempts: 1 });
  });
});
