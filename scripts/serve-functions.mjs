import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const visionProvider = process.env.VISION_PROVIDER ?? "deepseek";
const apiKey = process.env.API_KEY ?? process.env.DEEPSEEK_API_KEY ?? process.env.DEEPSEEK_KEY;
if (!apiKey && visionProvider !== "mock") {
  console.error(
    "API_KEY is not set. Export API_KEY in the OS environment before starting functions.",
  );
  process.exit(1);
}

const tempDirectory = mkdtempSync(join(tmpdir(), "cookcook-functions-"));
const envFile = join(tempDirectory, ".env");
const values = {
  API_KEY: apiKey ?? "",
  VISION_PROVIDER: visionProvider,
  DEEPSEEK_BASE_URL: process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com",
  DEEPSEEK_MODEL: process.env.DEEPSEEK_MODEL ?? "deepseek-flash",
  OCR_ENDPOINT: process.env.OCR_ENDPOINT ?? "",
  OCR_API_KEY: process.env.OCR_API_KEY ?? "",
  FCM_SEND_ENDPOINT: process.env.FCM_SEND_ENDPOINT ?? "https://fcm.googleapis.com/fcm/send",
  FCM_SERVER_KEY: process.env.FCM_SERVER_KEY ?? "",
  WECHAT_APP_ID: process.env.WECHAT_APP_ID ?? "",
  WECHAT_APP_SECRET: process.env.WECHAT_APP_SECRET ?? "",
  WECHAT_REDIRECT_URI: process.env.WECHAT_REDIRECT_URI ?? "",
  WECHAT_STATE_SECRET: process.env.WECHAT_STATE_SECRET ?? "",
  APP_URL: process.env.APP_URL ?? "http://127.0.0.1:5173",
};

writeFileSync(
  envFile,
  Object.entries(values)
    .map(([key, value]) => `${key}=${value}`)
    .join("\n"),
  "utf8",
);

const command = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const child = spawn(command, ["exec", "supabase", "functions", "serve", "--env-file", envFile], {
  stdio: "inherit",
  shell: process.platform === "win32",
});

const cleanup = () => rmSync(tempDirectory, { force: true, recursive: true });
child.on("exit", (code) => {
  cleanup();
  process.exit(code ?? 0);
});
process.on("SIGINT", () => child.kill("SIGINT"));
process.on("SIGTERM", () => child.kill("SIGTERM"));
process.on("exit", cleanup);
