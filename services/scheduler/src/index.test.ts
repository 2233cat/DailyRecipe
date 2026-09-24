import { describe, expect, it, vi } from "vitest";
import { dispatchReminders } from "./index";

describe("reminder scheduler", () => {
  it("calls the reminder dispatcher endpoint", async () => {
    const fetchImplementation = vi.fn(async () => ({
      ok: true,
      json: async () => ({ notifications: 2, pushResults: [] }),
      text: async () => "",
    })) as unknown as typeof fetch;

    await expect(dispatchReminders("http://127.0.0.1:54321", fetchImplementation)).resolves.toEqual(
      { notifications: 2, pushResults: [] },
    );
    expect(fetchImplementation).toHaveBeenCalledWith(
      "http://127.0.0.1:54321/functions/v1/dispatch-reminders",
      expect.objectContaining({ method: "POST" }),
    );
  });
});
