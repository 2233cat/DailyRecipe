import { getSupabaseClient } from "../lib/supabase";

export interface UserProfile {
  userId: string;
  displayName: string | null;
  avatarUrl: string | null;
  tastePreferences: string[];
  dietaryRestrictions: string[];
  fatLossMode: boolean;
}

export interface UserProfilePatch {
  displayName?: string | null;
  avatarUrl?: string | null;
  tastePreferences?: string[];
  dietaryRestrictions?: string[];
  fatLossMode?: boolean;
}

interface ProfileRow {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  taste_preferences: string[] | null;
  dietary_restrictions: string[] | null;
  fat_loss_mode: boolean | null;
}

function mapProfile(row: ProfileRow): UserProfile {
  return {
    userId: row.id,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    tastePreferences: row.taste_preferences ?? [],
    dietaryRestrictions: row.dietary_restrictions ?? [],
    fatLossMode: row.fat_loss_mode ?? false,
  };
}

async function getAuthenticatedUser() {
  const client = await getSupabaseClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) throw new Error("Authentication is required.");
  return { client, user };
}

export async function getCurrentUserProfile(): Promise<UserProfile> {
  const { client, user } = await getAuthenticatedUser();
  const { data, error } = await client
    .from("profiles")
    .select("id, display_name, avatar_url, taste_preferences, dietary_restrictions, fat_loss_mode")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw error;
  if (data) return mapProfile(data as unknown as ProfileRow);

  return {
    userId: user.id,
    displayName: null,
    avatarUrl: null,
    tastePreferences: [],
    dietaryRestrictions: [],
    fatLossMode: false,
  };
}

export async function updateCurrentUserProfile(patch: UserProfilePatch): Promise<UserProfile> {
  const { client, user } = await getAuthenticatedUser();
  const row: Record<string, unknown> = { id: user.id };
  if (patch.displayName !== undefined) row.display_name = patch.displayName;
  if (patch.avatarUrl !== undefined) row.avatar_url = patch.avatarUrl;
  if (patch.tastePreferences !== undefined) row.taste_preferences = patch.tastePreferences;
  if (patch.dietaryRestrictions !== undefined) {
    row.dietary_restrictions = patch.dietaryRestrictions;
  }
  if (patch.fatLossMode !== undefined) row.fat_loss_mode = patch.fatLossMode;

  const { data, error } = await client
    .from("profiles")
    .upsert(row, { onConflict: "id" })
    .select("id, display_name, avatar_url, taste_preferences, dietary_restrictions, fat_loss_mode")
    .single();

  if (error) throw error;
  return mapProfile(data as unknown as ProfileRow);
}
