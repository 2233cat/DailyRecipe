import { z } from "zod";
import { IsoDateTimeSchema, UuidSchema } from "./common";
import { addDays } from "./expiry";

export const ReminderChannelSchema = z.enum(["in_app", "android_fcm"]);
export type ReminderChannel = z.infer<typeof ReminderChannelSchema>;

export const ReminderPreferenceSchema = z.object({
  userId: UuidSchema,
  enabled: z.boolean(),
  daysBefore: z.number().int().min(0).max(30),
  reminderTime: z.string().regex(/^\d{2}:\d{2}$/),
  timezoneOffsetMinutes: z.number().int().min(-720).max(840),
  channel: ReminderChannelSchema,
});
export type ReminderPreference = z.infer<typeof ReminderPreferenceSchema>;

export const ReminderJobStatusSchema = z.enum([
  "pending",
  "processing",
  "sent",
  "failed",
  "cancelled",
]);
export type ReminderJobStatus = z.infer<typeof ReminderJobStatusSchema>;

export const ReminderJobSchema = z.object({
  id: UuidSchema,
  userId: UuidSchema,
  pantryLotId: UuidSchema,
  idempotencyKey: z.string().min(1),
  scheduledFor: IsoDateTimeSchema,
  status: ReminderJobStatusSchema,
  attempts: z.number().int().min(0),
  maxAttempts: z.number().int().positive(),
  lastError: z.string().nullable(),
});
export type ReminderJob = z.infer<typeof ReminderJobSchema>;

export interface PantryReminderPlan {
  pantryLotId: string;
  reminderDate: string;
  scheduledFor: string;
  idempotencyKey: string;
}

export function buildPantryReminderPlan(input: {
  pantryLotId: string;
  expiresOn: string;
  daysBefore: number;
  reminderTime: string;
  timezoneOffsetMinutes: number;
}): PantryReminderPlan {
  const reminderDate = addDays(input.expiresOn, -input.daysBefore);
  const [hours, minutes] = input.reminderTime.split(":").map(Number);
  const [year, month, day] = reminderDate.split("-").map(Number);
  const utcMilliseconds =
    Date.UTC(year!, month! - 1, day!, hours!, minutes!) - input.timezoneOffsetMinutes * 60 * 1000;

  return {
    pantryLotId: input.pantryLotId,
    reminderDate,
    scheduledFor: new Date(utcMilliseconds).toISOString(),
    idempotencyKey: `pantry:${input.pantryLotId}:${reminderDate}:${input.reminderTime}`,
  };
}

export function parseReminderTime(value: string) {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return { hours, minutes };
}
