import { trackEvent } from "../lib/monitoring";
import { getSupabaseClient } from "../lib/supabase";

export async function deleteCurrentAccount(): Promise<void> {
  const client = await getSupabaseClient();
  const { data, error } = await client.functions.invoke("delete-account", { body: {} });
  if (error) throw error;
  if (!data?.deleted) throw new Error("Account deletion was not confirmed.");
  trackEvent("account_deleted");
  await client.auth.signOut();
}
