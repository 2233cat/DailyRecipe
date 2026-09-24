import { afterEach, describe, expect, it, vi } from "vitest";
import { captureException, trackEvent } from "./monitoring";

describe("monitoring", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("sends events to the configured endpoint", async () => {
    const fetchMock = vi.fn(async () => new Response("{}"));
    vi.stubEnv("VITE_MONITORING_ENDPOINT", "https://monitoring.example.test/events");
    vi.stubGlobal("fetch", fetchMock);

    trackEvent("share_menu", { count: 2 });
    await Promise.resolve();

    expect(fetchMock).toHaveBeenCalled();
  });

  it("normalizes thrown values", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => captureException(new Error("boom"))).not.toThrow();
    errorSpy.mockRestore();
  });
});
