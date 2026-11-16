import { cleanRecipeTitle } from "./recipe-title.mjs";
import { cleanRecipeStepLines } from "./recipe-step.mjs";

const LOCAL_SUPABASE_URL = "http://127.0.0.1:54321";
const LOCAL_SERVICE_ROLE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";
const PAGE_SIZE = 1000;
const UPDATE_BATCH_SIZE = 250;
const apply = process.argv.includes("--apply");
const supabaseUrl = (process.env.SUPABASE_URL ?? LOCAL_SUPABASE_URL).replace(/\/$/, "");
const serviceRoleKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  (supabaseUrl === LOCAL_SUPABASE_URL ? LOCAL_SERVICE_ROLE_KEY : null);

if (!serviceRoleKey) {
  throw new Error("SUPABASE_SERVICE_ROLE_KEY is required for remote cleanup.");
}

const headers = {
  apikey: serviceRoleKey,
  Authorization: `Bearer ${serviceRoleKey}`,
  "Content-Type": "application/json",
};

async function postUpdates(updates) {
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/apply_recipe_translation_cleanup`, {
    method: "POST",
    headers,
    body: JSON.stringify({ p_updates: updates }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) {
    throw new Error(`Cleanup update failed (${response.status}): ${await response.text()}`);
  }
  return Number(await response.json());
}

const stats = {
  scanned: 0,
  titleChanges: 0,
  stepChanges: 0,
  removedStepLines: 0,
  updatedRows: 0,
};
const pending = [];
const samples = [];

for (let offset = 0; ; offset += PAGE_SIZE) {
  const response = await fetch(
    `${supabaseUrl}/rest/v1/recipe_translations?select=recipe_id,locale,title,step_lines&locale=eq.zh-CN&order=recipe_id.asc&limit=${PAGE_SIZE}&offset=${offset}`,
    { headers, signal: AbortSignal.timeout(60_000) },
  );
  if (!response.ok) {
    throw new Error(`Translation read failed (${response.status}): ${await response.text()}`);
  }

  const rows = await response.json();
  if (!Array.isArray(rows) || rows.length === 0) break;

  for (const row of rows) {
    stats.scanned += 1;
    const title = cleanRecipeTitle(row.title);
    const stepLines = cleanRecipeStepLines(row.step_lines ?? []);
    const titleChanged = title !== row.title;
    const stepsChanged =
      stepLines.length !== row.step_lines.length ||
      stepLines.some((line, index) => line !== row.step_lines[index]);

    if (!titleChanged && !stepsChanged) continue;
    if (samples.length < 8) {
      samples.push({
        recipeId: row.recipe_id,
        beforeTitle: row.title,
        afterTitle: title,
        beforeSteps: row.step_lines,
        afterSteps: stepLines,
      });
    }
    if (titleChanged) stats.titleChanges += 1;
    if (stepsChanged) {
      stats.stepChanges += 1;
      stats.removedStepLines += Math.max(0, row.step_lines.length - stepLines.length);
    }
    pending.push({
      recipe_id: row.recipe_id,
      locale: row.locale,
      title,
      step_lines: stepLines,
    });

    if (apply && pending.length >= UPDATE_BATCH_SIZE) {
      stats.updatedRows += await postUpdates(pending.splice(0, pending.length));
    }
  }

  process.stdout.write(`Scanned ${stats.scanned} translations...\n`);
  if (rows.length < PAGE_SIZE) break;
}

if (apply && pending.length > 0) {
  stats.updatedRows += await postUpdates(pending);
}

process.stdout.write(
  `${JSON.stringify(
    {
      mode: apply ? "apply" : "dry-run",
      ...stats,
      pendingRows: apply ? 0 : pending.length,
      samples,
    },
    null,
    2,
  )}\n`,
);
