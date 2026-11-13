import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const LOCAL_SUPABASE_URL = "http://127.0.0.1:54321";
const LOCAL_SERVICE_ROLE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";
const DATASET_LICENSE = "unverified-user-provided-dataset";
const DATASET_ATTRIBUTION = "User-provided b95dc-main recipe dataset";

function normalizeWhitespace(value) {
  return String(value ?? "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\u00a0/g, " ")
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

function splitDatasetList(value) {
  return normalizeWhitespace(value)
    .split("#")
    .map((part) => part.trim())
    .filter(Boolean);
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function normalizeImageUrl(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return null;

  const withProtocol = raw.startsWith("//") ? `https:${raw}` : raw.replace(/^http:/i, "https:");
  try {
    const url = new URL(withProtocol);
    return ["http:", "https:"].includes(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
}

function parseMinutes(value) {
  const text = normalizeWhitespace(value).replace(/[～~—–]/g, "-");
  const hours = text.match(/(\d+(?:\.\d+)?)\s*小时/);
  if (hours) return Math.max(1, Math.round(Number(hours[1]) * 60));

  const range = text.match(/(\d+)\s*-\s*(\d+)\s*分钟/);
  if (range) return Math.max(1, Math.round((Number(range[1]) + Number(range[2])) / 2));

  const minutes = text.match(/(\d+)\s*分钟/);
  if (minutes) return Math.max(1, Number(minutes[1]));

  const number = text.match(/\d+/);
  return number ? Math.max(1, Number(number[0])) : 30;
}

function inferCuisine(text) {
  if (/日式|日本|和风/.test(text)) return "日式";
  if (/韩式|韩国|泡菜/.test(text)) return "韩式";
  if (/泰式|泰国|冬阴功/.test(text)) return "泰式";
  if (/西餐|意大利|意式|法式|美式|披萨|烘焙|蛋糕|面包/.test(text)) return "西餐";
  return "中餐";
}

function inferDishType(text) {
  if (/汤|羹|煲汤/.test(text)) return "汤";
  if (/粥/.test(text)) return "粥";
  if (/面|粉|意面|馄饨|饺子|馒头|包子/.test(text)) return "面食";
  if (/甜品|蛋糕|饼干|布丁|派|酥|糖水|冰淇淋/.test(text)) return "甜品";
  if (/饮品|果汁|奶茶|咖啡|豆浆|茶饮|鸡尾酒/.test(text)) return "饮品";
  return "主菜";
}

function inferDifficulty(value) {
  const difficulty = Number(normalizeWhitespace(value));
  if (difficulty <= 0) return "easy";
  if (difficulty <= 1) return "medium";
  return "hard";
}

function cleanSteps(value) {
  return splitDatasetList(value)
    .map((step) =>
      step
        .replace(/^\s*(?:步骤\s*)?\d+\s*[.、:：]\s*/u, "")
        .replace(/^\s*[▲△]\s*/u, "")
        .trim(),
    )
    .filter(Boolean);
}

const TITLE_MODIFIER_PREFIXES = [
  "手把手教你做",
  "手把手教你",
  "一看就会",
  "新手也能做",
  "新手友好",
  "好吃到没朋友",
  "下饭神器",
  "超级下饭",
  "超下饭",
  "太下饭",
  "巨下饭",
  "超简单省事",
  "超简单",
  "十分钟搞定",
  "简单易做",
  "零失败",
  "妈妈牌",
  "奶奶牌",
  "外婆牌",
  "老爸牌",
  "懒人版",
  "懒人",
  "快手",
  "快速",
  "秘制",
  "私房",
  "招牌",
  "经典",
  "正宗",
  "地道",
  "网红",
  "爆款",
  "家常版",
  "家常",
  "自制",
  "健康",
  "低脂",
  "减脂",
  "营养",
  "美味",
  "香喷喷",
  "香气四溢",
  "酸甜可口",
  "百吃不厌",
  "酸辣过瘾",
  "超解馋",
  "超浓郁",
  "超好吃",
  "初春必备",
  "夏日必备",
  "冬日必备",
  "秋冬滋补",
  "不上火的",
  "无敌",
  "省事",
].sort((left, right) => right.length - left.length);

function cleanRecipeTitle(value) {
  const original = normalizeWhitespace(value).replace(/\s+/g, " ").trim();
  let title = original
    .replace(/#[^#]{1,40}#/gu, " ")
    .replace(/[（(][^）)]{0,24}[）)]/gu, "")
    .replace(/^[【[][^】\]]{1,24}[】\]]\s*/u, "")
    .replace(/\s*[|｜]\s*.*$/u, "")
    .trim();
  const colon = title.match(/^[^：:]{1,18}[：:]\s*(.+)$/u);
  if (colon?.[1]?.trim()) title = colon[1].trim();

  const servingMarker = title.match(/(?:这碗|这道|这份|这盘|这款)\s*(.+)$/u);
  if (servingMarker?.[1]?.trim() && (servingMarker.index ?? 0) > 0) {
    title = servingMarker[1].trim();
  }

  title = title
    .replace(/\s+(?:好吃到.*|太香了.*|香到.*|做法(?:大全)?|教程|一学就会.*|赶紧收藏.*)$/u, "")
    .trim();
  let changed = true;
  while (changed) {
    changed = false;
    for (const prefix of TITLE_MODIFIER_PREFIXES) {
      if (title.startsWith(prefix) && title.length > prefix.length + 1) {
        title = title
          .slice(prefix.length)
          .replace(/^[\s·:：-]+/u, "")
          .trim();
        changed = true;
        break;
      }
    }
  }
  return title.replace(/^[\s，,。！!？?~～—]+|[\s，,。！!？?~～—]+$/gu, "") || original;
}

function stableUuid(namespace, value) {
  const chars = createHash("sha256")
    .update(`${namespace}:${value}`)
    .digest("hex")
    .slice(0, 32)
    .split("");
  chars[12] = "5";
  chars[16] = "8";
  const hex = chars.join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(
    16,
    20,
  )}-${hex.slice(20)}`;
}

export function parseCsv(text) {
  const source = text.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (inQuotes) {
      if (character === '"') {
        if (source[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"') {
      inQuotes = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && source[index + 1] === "\n") index += 1;
      row.push(field);
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((value) => value.length > 0)) rows.push(row);
  }

  if (inQuotes) throw new Error("CSV ended inside a quoted field.");
  return rows;
}

export function normalizeRecipeRow(row, index) {
  const sourceId = normalizeWhitespace(row.id) || normalizeWhitespace(row.did) || String(index + 1);
  const title = cleanRecipeTitle(row.title);
  const ingredientNames = splitDatasetList(row.yl);
  const ingredientAmounts = splitDatasetList(row.fl);
  const steps = cleanSteps(row.steptext);
  const category = normalizeWhitespace(row.zid).replace(/\s+/g, " ") || "家常菜";
  const categoryTags = normalizeWhitespace(row.cid)
    .split(/[\n,#]+/u)
    .map((value) => value.trim())
    .filter(Boolean);
  const tags = unique([category, ...categoryTags]).slice(0, 12);

  if (!title) return { skipped: "missing-title" };
  if (ingredientNames.length === 0) return { skipped: "missing-ingredients" };
  if (steps.length === 0) return { skipped: "missing-steps" };

  const searchableText = `${title} ${tags.join(" ")}`;
  const cuisine = inferCuisine(searchableText);
  const dishType = inferDishType(searchableText);
  const recipeId = stableUuid("b95dc-recipe", sourceId);
  const subtitle = unique([category, ...categoryTags.slice(0, 2)]).join(" · ") || "家常菜";
  const description =
    normalizeWhitespace(row.desc || row.tip).replace(/\s+/g, " ") ||
    `${subtitle}菜谱，来自 b95dc 数据集。`;
  const ingredients = ingredientNames.map((name, position) => {
    const amount = ingredientAmounts[position] ?? "适量";
    return {
      id: stableUuid("b95dc-ingredient", `${sourceId}:${position}`),
      recipe_id: recipeId,
      ingredient_id: null,
      name,
      amount: null,
      unit: amount,
      raw_text: `${name} ${amount}`.trim(),
      is_optional: false,
      position,
    };
  });
  const stepRows = steps.map((instruction, position) => ({
    id: stableUuid("b95dc-step", `${sourceId}:${position}`),
    recipe_id: recipeId,
    step_order: position + 1,
    instruction,
    duration_minutes: null,
    image_object_key: null,
  }));
  const imageUrl = normalizeImageUrl(row.thumb);
  const number = `B95-${String(sourceId).padStart(5, "0")}`;

  return {
    recipe: {
      id: recipeId,
      owner_id: null,
      number,
      source_locale: "zh-CN",
      tags,
      time_minutes: parseMinutes(row.costtime),
      servings: 2,
      collection: `b95dc · ${category}`,
      status: "published",
      visibility: "public",
      cuisine,
      dish_type: dishType,
      difficulty: inferDifficulty(row.difficulty),
      image_url: imageUrl,
      source_url: null,
      license: DATASET_LICENSE,
      attribution: DATASET_ATTRIBUTION,
    },
    translation: {
      recipe_id: recipeId,
      locale: "zh-CN",
      title,
      subtitle,
      description,
      ingredient_lines: ingredientNames,
      step_lines: steps,
      status: "source",
      provider: null,
      reviewed_by: null,
      translated_at: null,
    },
    ingredients,
    steps: stepRows,
    cuisine,
    dishType,
  };
}

function parseArgs(args) {
  const options = {
    csvPath: null,
    dryRun: false,
    limit: null,
    batchSize: 200,
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--csv") {
      options.csvPath = args[index + 1];
      index += 1;
    } else if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg === "--limit") {
      options.limit = Number(args[index + 1]);
      index += 1;
    } else if (arg === "--batch-size") {
      options.batchSize = Number(args[index + 1]);
      index += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!options.csvPath) throw new Error("Missing required --csv <path> argument.");
  if (options.limit !== null && (!Number.isFinite(options.limit) || options.limit <= 0)) {
    throw new Error("--limit must be a positive number.");
  }
  if (!Number.isInteger(options.batchSize) || options.batchSize <= 0) {
    throw new Error("--batch-size must be a positive integer.");
  }
  return options;
}

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL ?? LOCAL_SUPABASE_URL).replace(/\/$/, "");
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    (url === LOCAL_SUPABASE_URL ? LOCAL_SERVICE_ROLE_KEY : null);
  if (!key) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is required when importing to a non-local Supabase project.",
    );
  }
  return { url, key };
}

async function request(config, path, options = {}) {
  const response = await fetch(`${config.url}${path}`, {
    method: options.method ?? "GET",
    headers: {
      apikey: config.key,
      Authorization: `Bearer ${config.key}`,
      "Content-Type": "application/json",
      ...(options.prefer ? { Prefer: options.prefer } : {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: AbortSignal.timeout(60_000),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`${options.method ?? "GET"} ${path} failed (${response.status}): ${body}`);
  }
}

async function postRows(config, table, rows, conflictColumns) {
  const chunkSize = 500;
  for (let index = 0; index < rows.length; index += chunkSize) {
    const chunk = rows.slice(index, index + chunkSize);
    await request(config, `/rest/v1/${table}?on_conflict=${encodeURIComponent(conflictColumns)}`, {
      method: "POST",
      body: chunk,
      prefer: "resolution=merge-duplicates,return=minimal",
    });
  }
}

async function deleteChildren(config, table, recipeIds) {
  const chunkSize = 80;
  for (let index = 0; index < recipeIds.length; index += chunkSize) {
    const chunk = recipeIds.slice(index, index + chunkSize);
    await request(config, `/rest/v1/${table}?recipe_id=in.(${chunk.join(",")})`, {
      method: "DELETE",
      prefer: "return=minimal",
    });
  }
}

async function importBatch(config, records) {
  const recipeIds = records.map((record) => record.recipe.id);
  await postRows(
    config,
    "recipes",
    records.map((record) => record.recipe),
    "id",
  );
  await postRows(
    config,
    "recipe_translations",
    records.map((record) => record.translation),
    "recipe_id,locale",
  );
  await deleteChildren(config, "recipe_ingredients", recipeIds);
  await deleteChildren(config, "recipe_steps", recipeIds);
  await postRows(
    config,
    "recipe_ingredients",
    records.flatMap((record) => record.ingredients),
    "id",
  );
  await postRows(
    config,
    "recipe_steps",
    records.flatMap((record) => record.steps),
    "id",
  );
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const csvPath = resolve(options.csvPath);
  const csv = await readFile(csvPath, "utf8");
  const rows = parseCsv(csv);
  const headers = rows.shift()?.map((header) => header.trim()) ?? [];
  if (!headers.includes("title") || !headers.includes("steptext")) {
    throw new Error("CSV is missing required title or steptext columns.");
  }

  const config = options.dryRun ? null : getSupabaseConfig();
  if (config) {
    await request(config, "/rest/v1/recipes?select=id&limit=1");
  }

  const stats = {
    parsed: 0,
    imported: 0,
    skipped: {},
    images: 0,
    cuisines: {},
    dishTypes: {},
  };
  let batch = [];
  const maxRows = Math.min(rows.length, options.limit ?? Number.POSITIVE_INFINITY);

  for (let index = 0; index < maxRows; index += 1) {
    const values = rows[index];
    const row = Object.fromEntries(headers.map((header, column) => [header, values[column] ?? ""]));
    const normalized = normalizeRecipeRow(row, index);
    stats.parsed += 1;

    if (normalized.skipped) {
      stats.skipped[normalized.skipped] = (stats.skipped[normalized.skipped] ?? 0) + 1;
      continue;
    }

    stats.imported += 1;
    if (normalized.recipe.image_url) stats.images += 1;
    stats.cuisines[normalized.cuisine] = (stats.cuisines[normalized.cuisine] ?? 0) + 1;
    stats.dishTypes[normalized.dishType] = (stats.dishTypes[normalized.dishType] ?? 0) + 1;
    batch.push(normalized);

    if (batch.length >= options.batchSize) {
      if (config) await importBatch(config, batch);
      batch = [];
    }

    if (stats.parsed % 5_000 === 0) {
      process.stdout.write(
        `Processed ${stats.parsed}/${maxRows}, imported ${stats.imported}, skipped ${
          stats.parsed - stats.imported
        }\n`,
      );
    }
  }

  if (config && batch.length > 0) await importBatch(config, batch);
  process.stdout.write(
    `${JSON.stringify({ dryRun: options.dryRun, maxRows, ...stats }, null, 2)}\n`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    process.stderr.write(`${error.stack ?? error.message}\n`);
    process.exitCode = 1;
  });
}
