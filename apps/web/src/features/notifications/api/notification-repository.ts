import {
  buildPantryReminderPlan,
  type ReminderChannel,
  type ReminderPreference,
} from "@cookcook/domain";
import { getSupabaseClient, isSupabaseConfigured } from "../../../lib/supabase";
import type { PantryLotRecord } from "../../pantry/api/pantry-repository";

export interface NotificationRecord {
  id: string;
  type: string;
  title: string;
  body: string;
  scheduledFor: string;
  deliveredAt: string | null;
  readAt: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

interface PreferenceRow {
  user_id: string;
  reminder_enabled: boolean;
  days_before: number;
  reminder_time: string;
  timezone_offset_minutes: number;
  channel: ReminderChannel;
}

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  body: string;
  scheduled_for: string;
  delivered_at: string | null;
  read_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

async function getAuthenticatedClient() {
  if (!isSupabaseConfigured()) return null;

  const client = await getSupabaseClient();
  const {
    data: { user },
  } = await client.auth.getUser();

  return user ? { client, user } : null;
}

function mapPreference(row: PreferenceRow): ReminderPreference {
  return {
    userId: row.user_id,
    enabled: row.reminder_enabled,
    daysBefore: row.days_before,
    reminderTime: row.reminder_time.slice(0, 5),
    timezoneOffsetMinutes: row.timezone_offset_minutes,
    channel: row.channel,
  };
}

function mapNotification(row: NotificationRow): NotificationRecord {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    scheduledFor: row.scheduled_for,
    deliveredAt: row.delivered_at,
    readAt: row.read_at,
    metadata: row.metadata ?? {},
    createdAt: row.created_at,
  };
}

export async function getNotificationPreference(): Promise<ReminderPreference | null> {
  const authenticated = await getAuthenticatedClient();
  if (!authenticated) return null;

  const { client, user } = authenticated;
  const { data, error } = await client
    .from("notification_preferences")
    .select(
      "user_id, reminder_enabled, days_before, reminder_time, timezone_offset_minutes, channel",
    )
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) throw error;
  if (data) return mapPreference(data as unknown as PreferenceRow);

  const { data: created, error: createError } = await client
    .from("notification_preferences")
    .insert({ user_id: user.id })
    .select(
      "user_id, reminder_enabled, days_before, reminder_time, timezone_offset_minutes, channel",
    )
    .single();

  if (createError) throw createError;
  return mapPreference(created as unknown as PreferenceRow);
}

export async function saveNotificationPreference(
  preference: Omit<ReminderPreference, "userId">,
): Promise<ReminderPreference> {
  const authenticated = await getAuthenticatedClient();
  if (!authenticated) throw new Error("Authentication is required.");

  const { client, user } = authenticated;
  const { data, error } = await client
    .from("notification_preferences")
    .upsert(
      {
        user_id: user.id,
        reminder_enabled: preference.enabled,
        days_before: preference.daysBefore,
        reminder_time: preference.reminderTime,
        timezone_offset_minutes: preference.timezoneOffsetMinutes,
        channel: preference.channel,
      },
      { onConflict: "user_id" },
    )
    .select(
      "user_id, reminder_enabled, days_before, reminder_time, timezone_offset_minutes, channel",
    )
    .single();

  if (error) throw error;
  return mapPreference(data as unknown as PreferenceRow);
}

export async function listNotifications(): Promise<NotificationRecord[]> {
  const authenticated = await getAuthenticatedClient();
  if (!authenticated) return [];

  const { client } = authenticated;
  const { data, error } = await client
    .from("notifications")
    .select("id, type, title, body, scheduled_for, delivered_at, read_at, metadata, created_at")
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) throw error;
  return ((data ?? []) as unknown as NotificationRow[]).map(mapNotification);
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const authenticated = await getAuthenticatedClient();
  if (!authenticated) throw new Error("Authentication is required.");

  const { client } = authenticated;
  const { error } = await client
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .is("read_at", null);

  if (error) throw error;
}

export async function syncPantryReminders(
  lots: readonly PantryLotRecord[],
  preference: ReminderPreference,
): Promise<number> {
  const authenticated = await getAuthenticatedClient();
  if (!authenticated) return 0;
  if (!preference.enabled) return 0;

  const { client, user } = authenticated;
  const jobs = lots
    .filter((lot) => lot.actualExpiryDate >= new Date().toISOString().slice(0, 10))
    .map((lot) =>
      buildPantryReminderPlan({
        pantryLotId: lot.id,
        expiresOn: lot.actualExpiryDate,
        daysBefore: preference.daysBefore,
        reminderTime: preference.reminderTime,
        timezoneOffsetMinutes: preference.timezoneOffsetMinutes,
      }),
    );

  if (jobs.length > 0) {
    const { error } = await client.from("reminder_jobs").upsert(
      jobs.map((job) => ({
        user_id: user.id,
        pantry_lot_id: job.pantryLotId,
        idempotency_key: job.idempotencyKey,
        scheduled_for: job.scheduledFor,
      })),
      { onConflict: "user_id,idempotency_key", ignoreDuplicates: true },
    );
    if (error) throw error;
  }

  const { data, error } = await client.rpc("process_due_reminders");
  if (error) throw error;
  return typeof data === "number" ? data : 0;
}
export async function registerDeviceToken(token: string): Promise<void> {
  const authenticated = await getAuthenticatedClient();
  if (!authenticated) throw new Error("Authentication is required.");

  const { client, user } = authenticated;
  const { error } = await client.from("device_tokens").upsert(
    {
      user_id: user.id,
      token,
      platform: "android",
    },
    { onConflict: "token" },
  );

  if (error) throw error;
}

export async function removeDeviceToken(token: string): Promise<void> {
  const authenticated = await getAuthenticatedClient();
  if (!authenticated) throw new Error("Authentication is required.");

  const { client } = authenticated;
  const { error } = await client.from("device_tokens").delete().eq("token", token);
  if (error) throw error;
}
