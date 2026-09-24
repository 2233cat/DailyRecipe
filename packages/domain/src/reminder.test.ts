import { describe, expect, it } from "vitest";
import { buildPantryReminderPlan, ReminderPreferenceSchema } from "./reminder";

describe("reminder planning", () => {
  it("schedules a pantry reminder using the configured local time", () => {
    expect(
      buildPantryReminderPlan({
        pantryLotId: "40000000-0000-4000-8000-000000000001",
        expiresOn: "2026-10-10",
        daysBefore: 2,
        reminderTime: "09:30",
        timezoneOffsetMinutes: 480,
      }),
    ).toEqual({
      pantryLotId: "40000000-0000-4000-8000-000000000001",
      reminderDate: "2026-10-08",
      scheduledFor: "2026-10-08T01:30:00.000Z",
      idempotencyKey: "pantry:40000000-0000-4000-8000-000000000001:2026-10-08:09:30",
    });
  });

  it("validates reminder preferences", () => {
    expect(
      ReminderPreferenceSchema.parse({
        userId: "40000000-0000-4000-8000-000000000001",
        enabled: true,
        daysBefore: 2,
        reminderTime: "09:00",
        timezoneOffsetMinutes: 480,
        channel: "in_app",
      }),
    ).toMatchObject({ enabled: true, daysBefore: 2 });
  });
});
