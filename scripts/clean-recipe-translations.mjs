import { writeFile } from "node:fs/promises";

import { reviewRecipeTitle } from "./recipe-title.mjs";
import {
  canOrganizeRecipeSteps,
  cleanRecipeStepLines,
  organizeRecipeStepLines,
} from "./recipe-step.mjs";

const LOCAL_SUPABASE_URL = "http://127.0.0.1:54321";
const LOCAL_SERVICE_ROLE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";
const PAGE_SIZE = 1000;
const UPDATE_BATCH_SIZE = 250;
const apply = process.argv.includes("--apply");
const jsonOutput = process.argv.includes("--json");
const reviewJsonOutput = process.argv.includes("--review-json");
const reviewChanges = process.argv.includes("--review-changes");
const organizeSteps = process.argv.includes("--organize-steps");
const syncRawSteps = process.argv.includes("--sync-raw-steps");
const outputPathIndex = process.argv.indexOf("--output");
const outputPath =
  outputPathIndex >= 0 && process.argv[outputPathIndex + 1]
    ? process.argv[outputPathIndex + 1]
    : null;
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

async function syncRawRecipeSteps() {
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/sync_recipe_steps_from_translations`, {
    method: "POST",
    headers,
    body: JSON.stringify({ p_limit: 100 }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) {
    throw new Error(`Raw step sync failed (${response.status}): ${await response.text()}`);
  }
  return Number(await response.json());
}

const stats = {
  scanned: 0,
  titleChanges: 0,
  stepChanges: 0,
  removedStepLines: 0,
  updatedRows: 0,
  reviewRows: 0,
  ambiguousTitles: 0,
  emptyStepRows: 0,
  organizedRows: 0,
  mergedStepLines: 0,
  skippedEmptyRows: 0,
  skippedMixedPhaseRows: 0,
  rawStepRecipes: 0,
};
const pending = [];
const samples = [];
const cleanedItems = [];

const NOISE_SIGNAL = /成品|一张|特别|好吃|美味|漂亮|好看|可爱|开胃|下饭|方便|简单|貌美/u;

function noiseContexts(steps) {
  return steps.flatMap((line, index) => {
    if (!NOISE_SIGNAL.test(line)) return [];
    return [
      {
        index,
        previous: index > 0 ? steps[index - 1] : null,
        line,
        cleaned_line: cleanRecipeStepLines([line]),
        next: index + 1 < steps.length ? steps[index + 1] : null,
      },
    ];
  });
}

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
    const titleReview = reviewRecipeTitle(row.title);
    const title = titleReview.title;
    const cleanedStepLines = cleanRecipeStepLines(row.step_lines ?? []);
    const canOrganize = canOrganizeRecipeSteps(cleanedStepLines);
    const organizedStepLines =
      organizeSteps && canOrganize ? organizeRecipeStepLines(cleanedStepLines) : [];
    const stepLines =
      organizeSteps && canOrganize ? organizedStepLines.map((step) => step.text) : cleanedStepLines;
    const titleChanged = title !== null && title !== row.title;
    const stepsChanged =
      stepLines.length !== row.step_lines.length ||
      stepLines.some((line, index) => line !== row.step_lines[index]);
    const orderChanged =
      organizedStepLines.length > 0 &&
      organizedStepLines.some(
        (step, index) =>
          step.sourceIndexes.length > 1 ||
          (index > 0 &&
            Math.min(...organizedStepLines[index - 1].sourceIndexes) >
              Math.min(...step.sourceIndexes)),
      );
    const needsReview = titleReview.needsReview || stepLines.length === 0;
    const reviewReasons = [
      ...titleReview.reviewReasons,
      ...(stepLines.length === 0 ? ["步骤均无有效操作"] : []),
    ];

    if (
      (jsonOutput || reviewJsonOutput || reviewChanges) &&
      (jsonOutput || (reviewJsonOutput && needsReview) || (reviewChanges && stepsChanged))
    ) {
      cleanedItems.push({
        recipe_id: row.recipe_id,
        before_title: row.title,
        title,
        before_step_lines: row.step_lines,
        step_lines: stepLines,
        step_phases: organizedStepLines.map((step) => step.phase),
        noise_contexts: noiseContexts(row.step_lines ?? []),
        title_changed: titleChanged,
        steps_changed: stepsChanged,
        order_changed: orderChanged,
        needs_review: needsReview,
        review_reasons: reviewReasons,
      });
    }

    if (needsReview) stats.reviewRows += 1;
    if (titleReview.needsReview) stats.ambiguousTitles += 1;
    if (stepLines.length === 0) stats.emptyStepRows += 1;
    if (orderChanged) stats.organizedRows += 1;
    if (organizeSteps && !canOrganize) stats.skippedMixedPhaseRows += 1;
    if (stepLines.length < cleanedStepLines.length) {
      stats.mergedStepLines += cleanedStepLines.length - stepLines.length;
    }

    if (!titleChanged && !stepsChanged) continue;
    if (samples.length < 8) {
      samples.push({
        recipeId: row.recipe_id,
        beforeTitle: row.title,
        afterTitle: title ?? row.title,
        beforeSteps: row.step_lines,
        afterSteps: stepLines,
      });
    }
    if (titleChanged) stats.titleChanges += 1;
    if (stepsChanged) {
      stats.stepChanges += 1;
      stats.removedStepLines += Math.max(0, row.step_lines.length - stepLines.length);
    }
    if (apply && stepLines.length === 0) {
      stats.skippedEmptyRows += 1;
      continue;
    }

    pending.push({
      recipe_id: row.recipe_id,
      locale: row.locale,
      title: title ?? row.title,
      step_lines: stepLines,
    });

    if (apply && pending.length >= UPDATE_BATCH_SIZE) {
      stats.updatedRows += await postUpdates(pending.splice(0, pending.length));
    }
  }

  if (!jsonOutput) process.stdout.write(`Scanned ${stats.scanned} translations...\n`);
  if (rows.length < PAGE_SIZE) break;
}

if (apply && pending.length > 0) {
  stats.updatedRows += await postUpdates(pending);
}
if (apply && syncRawSteps) {
  while (true) {
    const updated = await syncRawRecipeSteps();
    stats.rawStepRecipes += updated;
    if (updated === 0) break;
  }
}

const payload =
  jsonOutput || reviewJsonOutput || reviewChanges
    ? { items: cleanedItems }
    : {
        mode: apply ? "apply" : "dry-run",
        ...stats,
        pendingRows: apply ? 0 : pending.length,
        samples,
      };

if (outputPath) {
  await writeFile(outputPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
}

process.stdout.write(
  `${JSON.stringify(
    outputPath
      ? {
          mode: apply ? "apply" : "dry-run",
          ...stats,
          pendingRows: apply ? 0 : pending.length,
          outputPath,
        }
      : payload,
    null,
    2,
  )}\n`,
);
