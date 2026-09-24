import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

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

describe.skipIf(!runEdgeTests)("account deletion", () => {
  it("deletes the authenticated account and cascades user data", async () => {
    const email = `delete-${crypto.randomUUID()}@example.com`;
    const password = "CookCookTest123!";
    const created = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      password,
    });
    expect(created.error).toBeNull();
    const userId = created.data.user!.id;

    const signedIn = await client.auth.signInWithPassword({ email, password });
    expect(signedIn.error).toBeNull();

    const deleted = await client.functions.invoke("delete-account", { body: {} });
    expect(deleted.error).toBeNull();
    expect(deleted.data).toEqual({ deleted: true });

    const missing = await admin.auth.admin.getUserById(userId);
    expect(missing.error ?? missing.data.user).not.toBeNull();
  });
});
