import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const runEdgeTests = process.env.RUN_EDGE_TESTS === "true";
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
const client = createClient(supabaseUrl, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

let userId = "";

describe.skipIf(!runEdgeTests)("pantry vision import", () => {
  beforeAll(async () => {
    const email = `vision-${crypto.randomUUID()}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      password: "CookCookTest123!",
    });
    if (error || !data.user) throw error ?? new Error("Could not create vision test user");
    userId = data.user.id;
    const { error: signInError } = await client.auth.signInWithPassword({
      email,
      password: "CookCookTest123!",
    });
    if (signInError) throw signInError;
  });

  afterAll(async () => {
    if (userId) await admin.auth.admin.deleteUser(userId);
  });

  it("analyzes an uploaded image and confirms a pantry lot", async () => {
    const { data: session, error: sessionError } = await client
      .from("pantry_import_sessions")
      .insert({ user_id: userId })
      .select("id")
      .single();
    expect(sessionError).toBeNull();

    const objectKey = `${userId}/${session!.id}/test.png`;
    const png = Uint8Array.from(
      Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
        "base64",
      ),
    );
    const { error: uploadError } = await client.storage
      .from("pantry-imports")
      .upload(objectKey, new Blob([png], { type: "image/png" }), {
        contentType: "image/png",
      });
    expect(uploadError).toBeNull();

    const { error: updateError } = await client
      .from("pantry_import_sessions")
      .update({ image_object_keys: [objectKey] })
      .eq("id", session!.id);
    expect(updateError).toBeNull();

    const { data: analysis, error: analysisError } = await client.functions.invoke(
      "analyze-pantry",
      { body: { sessionId: session!.id } },
    );
    expect(analysisError).toBeNull();
    expect(analysis.items).toHaveLength(1);

    const { data: item, error: itemError } = await client
      .from("pantry_import_items")
      .select("id")
      .eq("session_id", session!.id)
      .single();
    expect(itemError).toBeNull();

    const { data: ingredient, error: ingredientError } = await client
      .from("ingredients")
      .select("id")
      .eq("name_en", "Milk")
      .single();
    expect(ingredientError).toBeNull();

    const { data: confirmed, error: confirmError } = await client.rpc("confirm_pantry_import", {
      p_session_id: session!.id,
      p_items: [
        {
          importItemId: item!.id,
          ingredientId: ingredient!.id,
          quantity: 1,
          unit: "盒",
          storageMethod: "refrigerated",
          purchasedOn: "2026-09-24",
          actualExpiryDate: "2026-10-05",
          expirySource: "user",
          expiryDateType: "use_by",
        },
      ],
    });
    expect(confirmError).toBeNull();
    expect(confirmed).toBe(1);

    const { data: lots, error: lotError } = await client
      .from("pantry_lots")
      .select("ingredient_id, actual_expiry_date")
      .eq("user_id", userId);
    expect(lotError).toBeNull();
    expect(lots).toContainEqual({
      ingredient_id: ingredient!.id,
      actual_expiry_date: "2026-10-05",
    });
  });
});
