import { pathToFileURL } from "node:url";

export async function dispatchReminders(
  supabaseUrl: string,
  fetchImplementation: typeof fetch = fetch,
) {
  const response = await fetchImplementation(
    `${supabaseUrl.replace(/\/$/, "")}/functions/v1/dispatch-reminders`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    },
  );

  if (!response.ok) {
    throw new Error(`Reminder dispatch failed: ${response.status} ${await response.text()}`);
  }

  return response.json() as Promise<{ notifications: number; pushResults: unknown[] }>;
}

function start() {
  const supabaseUrl = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
  const intervalMs = Number(process.env.REMINDER_INTERVAL_MS ?? "60000");

  const run = async () => {
    try {
      const result = await dispatchReminders(supabaseUrl);
      console.log(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          notifications: result.notifications,
          pushResults: result.pushResults.length,
        }),
      );
    } catch (error) {
      console.error(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    }
  };

  void run();
  setInterval(() => void run(), Math.max(10_000, intervalMs));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  start();
}
