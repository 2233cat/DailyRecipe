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

describe.skipIf(!runEdgeTests)("reminder dispatcher", () => {
  beforeAll(async () => {
    const email = `dispatcher-${crypto.randomUUID()}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      password: "CookCookTest123!",
    });
    if (error || !data.user) throw error ?? new Error("Could not create dispatcher test user");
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

  it("processes due jobs without a user request and remains idempotent", async () => {
    const { data: ingredient, error: ingredientError } = await admin
      .from("ingredients")
      .select("id")
      .eq("name_en", "Milk")
      .single();
    expect(ingredientError).toBeNull();

    const { data: lot, error: lotError } = await client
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
        user_id: userId,
      })
      .select("id")
      .single();
    expect(lotError).toBeNull();

    const deviceToken = `device-${crypto.randomUUID()}`;
    const { error: tokenError } = await client.from("device_tokens").insert({
      token: deviceToken,
      user_id: userId,
      platform: "android",
    });
    expect(tokenError).toBeNull();

    const key = `dispatcher:${crypto.randomUUID()}`;
    const { error: jobError } = await client.from("reminder_jobs").insert({
      idempotency_key: key,
      pantry_lot_id: lot!.id,
      scheduled_for: "2026-09-20T01:00:00.000Z",
      user_id: userId,
    });
    expect(jobError).toBeNull();

    const firstResponse = await fetch(`${supabaseUrl}/functions/v1/dispatch-reminders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    expect(firstResponse.ok).toBe(true);
    const firstPayload = await firstResponse.json();
    expect(firstPayload.notifications).toBeGreaterThanOrEqual(1);
    expect(firstPayload.pushResults).toContainEqual({
      notificationId: expect.any(String),
      token: deviceToken,
      sent: false,
      reason: "fcm_not_configured",
    });

    const secondResponse = await fetch(`${supabaseUrl}/functions/v1/dispatch-reminders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    const secondPayload = await secondResponse.json();
    expect(secondPayload.notifications).toBe(0);

    const { data: notifications, error: notificationError } = await client
      .from("notifications")
      .select("id")
      .eq("idempotency_key", `notification:${key}`);
    expect(notificationError).toBeNull();
    expect(notifications).toHaveLength(1);
  });
});
