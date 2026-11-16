import { createClient } from "npm:@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const PAGE_TIMEOUT_MS = 15_000;
const MODEL_TIMEOUT_MS = 30_000;
const MAX_PAGE_CHARS = 24_000;

interface PageMetadata {
  finalUrl: string;
  title: string;
  description: string;
  imageUrl: string | null;
  text: string;
}

interface NormalizedIngredient {
  name: string;
  amount: string;
}

interface NormalizedRecipe {
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
  timeMinutes: number;
  servings: number;
  cuisine: string | null;
  dishType: string | null;
  difficulty: "easy" | "medium" | "hard";
  imageUrl: string | null;
  ingredients: NormalizedIngredient[];
  steps: string[];
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

function isAllowedXiaohongshuHost(hostname: string) {
  return (
    hostname === "xiaohongshu.com" ||
    hostname.endsWith(".xiaohongshu.com") ||
    hostname === "xhslink.com" ||
    hostname.endsWith(".xhslink.com")
  );
}

function parseXiaohongshuUrl(value: unknown) {
  if (typeof value !== "string" || !value.trim()) throw new Error("请粘贴小红书链接。");

  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("小红书链接格式不正确。");
  }
  if (!["http:", "https:"].includes(url.protocol) || !isAllowedXiaohongshuHost(url.hostname)) {
    throw new Error("仅支持小红书或 xhslink.com 链接。");
  }
  return url;
}

function decodeHtml(value: string) {
  const namedEntities: Record<string, string> = {
    amp: "&",
    apos: "'",
    gt: ">",
    lt: "<",
    nbsp: " ",
    quot: '"',
  };
  return value
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (entity, name: string) => namedEntities[name.toLowerCase()] ?? entity);
}

function attribute(tag: string, name: string) {
  const match = new RegExp(`${name}\\s*=\\s*["']([^"']*)["']`, "i").exec(tag);
  return match ? decodeHtml(match[1]) : "";
}

function extractMeta(html: string) {
  const metadata = new Map<string, string>();
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = match[0];
    const key = attribute(tag, "property") || attribute(tag, "name");
    const content = attribute(tag, "content");
    if (key && content) metadata.set(key.toLowerCase(), content);
  }
  return metadata;
}

function extractJsonString(html: string, key: string) {
  const match = new RegExp(`"${key}"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"`, "i").exec(html);
  if (!match) return "";
  try {
    return decodeHtml(JSON.parse(`"${match[1]}"`));
  } catch {
    return decodeHtml(match[1]);
  }
}

function pageText(html: string) {
  return decodeHtml(
    html
      .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  ).slice(0, MAX_PAGE_CHARS);
}

async function fetchPage(initialUrl: URL): Promise<PageMetadata> {
  let current = initialUrl;

  for (let redirectCount = 0; redirectCount <= 4; redirectCount += 1) {
    const response = await fetch(current, {
      redirect: "manual",
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "zh-CN,zh;q=0.9",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
          "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new Error("小红书短链接缺少跳转地址。");
      const next = new URL(location, current);
      if (!isAllowedXiaohongshuHost(next.hostname)) {
        throw new Error("小红书链接跳转到了不支持的站点。");
      }
      current = next;
      continue;
    }

    if (!response.ok) throw new Error(`小红书页面读取失败（${response.status}）。`);
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html")) throw new Error("链接返回的不是小红书笔记页面。");

    const html = await response.text();
    const meta = extractMeta(html);
    const title =
      meta.get("og:title") ||
      meta.get("twitter:title") ||
      extractJsonString(html, "title") ||
      "小红书食谱";
    const description =
      meta.get("og:description") ||
      meta.get("description") ||
      extractJsonString(html, "desc") ||
      "";
    const imageUrl =
      meta.get("og:image") ||
      meta.get("twitter:image") ||
      extractJsonString(html, "urlDefault") ||
      extractJsonString(html, "image");

    return {
      finalUrl: current.toString(),
      title: title.trim(),
      description: description.trim(),
      imageUrl: /^https?:\/\//i.test(imageUrl) ? imageUrl : null,
      text: [title, description, pageText(html)]
        .filter(Boolean)
        .join("\n")
        .slice(0, MAX_PAGE_CHARS),
    };
  }

  throw new Error("小红书链接跳转次数过多。");
}

function extractJson(content: string) {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(content);
  return JSON.parse((fenced?.[1] ?? content).trim());
}

function cleanString(value: unknown, fallback = "") {
  return typeof value === "string" ? value.trim() : fallback;
}

function stringArray(value: unknown, limit: number) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object" && "name" in item) {
        return cleanString((item as { name?: unknown }).name);
      }
      return "";
    })
    .filter(Boolean)
    .slice(0, limit);
}

function normalizeRecipe(raw: Record<string, unknown>, page: PageMetadata): NormalizedRecipe {
  const rawIngredients = Array.isArray(raw.ingredients) ? raw.ingredients : [];
  const ingredients = rawIngredients
    .map((item): NormalizedIngredient | null => {
      if (typeof item === "string") {
        return item.trim() ? { name: item.trim(), amount: "适量" } : null;
      }
      if (!item || typeof item !== "object") return null;
      const record = item as Record<string, unknown>;
      const name = cleanString(record.name);
      if (!name) return null;
      return { name, amount: cleanString(record.amount, "适量") || "适量" };
    })
    .filter((item): item is NormalizedIngredient => item !== null)
    .slice(0, 30);
  const steps = stringArray(raw.steps, 30);
  const title = cleanString(raw.title, page.title).slice(0, 80);

  if (!title || ingredients.length === 0 || steps.length === 0) {
    throw new Error("没有从这篇笔记中识别到完整的食材和步骤，请换一个公开食谱链接。");
  }

  const cuisine = cleanString(raw.cuisine);
  const dishType = cleanString(raw.dishType);
  const difficulty = cleanString(raw.difficulty);
  const timeMinutes = Number(raw.timeMinutes);
  const servings = Number(raw.servings);
  const imageUrl = cleanString(raw.imageUrl, page.imageUrl ?? "");

  return {
    title,
    subtitle: cleanString(raw.subtitle, "小红书导入").slice(0, 80),
    description: cleanString(raw.description, page.description).slice(0, 1200),
    tags: stringArray(raw.tags, 8),
    timeMinutes: Number.isFinite(timeMinutes) ? Math.max(1, Math.min(timeMinutes, 600)) : 30,
    servings: Number.isFinite(servings) ? Math.max(1, Math.min(servings, 20)) : 2,
    cuisine: ["中餐", "西餐", "泰式", "日式", "韩式"].includes(cuisine) ? cuisine : null,
    dishType: ["主菜", "汤", "粥", "面食", "甜品", "饮品"].includes(dishType) ? dishType : null,
    difficulty: ["easy", "medium", "hard"].includes(difficulty)
      ? (difficulty as NormalizedRecipe["difficulty"])
      : "easy",
    imageUrl: /^https?:\/\//i.test(imageUrl) ? imageUrl : null,
    ingredients,
    steps,
  };
}

async function recognizeRecipe(page: PageMetadata) {
  if ((Deno.env.get("VISION_PROVIDER") ?? "deepseek") === "mock") {
    return normalizeRecipe(
      {
        title: page.title || "小红书食谱",
        subtitle: "开发环境示例",
        description: page.description || "从小红书链接导入的示例食谱。",
        tags: ["小红书", "私人食谱"],
        timeMinutes: 30,
        servings: 2,
        cuisine: "中餐",
        dishType: "主菜",
        difficulty: "easy",
        imageUrl: page.imageUrl,
        ingredients: [{ name: "主料", amount: "适量" }],
        steps: ["按照原帖步骤完成烹饪。"],
      },
      page,
    );
  }

  const apiKey =
    Deno.env.get("API_KEY") ?? Deno.env.get("DEEPSEEK_API_KEY") ?? Deno.env.get("DEEPSEEK_KEY");
  if (!apiKey) throw new Error("食谱识别模型未配置。");
  const baseUrl = (Deno.env.get("DEEPSEEK_BASE_URL") ?? "https://api.deepseek.com").replace(
    /\/$/,
    "",
  );
  const model = Deno.env.get("DEEPSEEK_MODEL") ?? "deepseek-flash";

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `你从公开的小红书笔记中提取私人食谱。只返回 JSON：
{"title":"","subtitle":"","description":"","tags":[""],"timeMinutes":30,"servings":2,
"cuisine":"中餐|西餐|泰式|日式|韩式|null","dishType":"主菜|汤|粥|面食|甜品|饮品|null",
"difficulty":"easy|medium|hard","imageUrl":null,
"ingredients":[{"name":"食材名","amount":"用量"}],"steps":["步骤"]}
只能依据给定正文提取，不得编造食材、用量或步骤。缺少内容时使用空数组。`,
        },
        {
          role: "user",
          content: [
            `笔记标题：${page.title}`,
            `原始链接：${page.finalUrl}`,
            `笔记正文：${page.text}`,
          ].join("\n"),
        },
      ],
    }),
    signal: AbortSignal.timeout(MODEL_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`食谱识别服务失败（${response.status}）。`);
  }

  const payload = await response.json();
  const content = payload.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new Error("食谱识别服务没有返回内容。");
  const raw = extractJson(content);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("食谱识别结果格式不正确。");
  }
  return normalizeRecipe(raw as Record<string, unknown>, page);
}

serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const authorization = request.headers.get("Authorization");
    if (!supabaseUrl || !anonKey || !authorization) {
      return jsonResponse({ error: "请先登录后再添加食谱。" }, 401);
    }

    const client = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
    });
    const {
      data: { user },
    } = await client.auth.getUser();
    if (!user) return jsonResponse({ error: "请先登录后再添加食谱。" }, 401);

    const body = await request.json();
    const sourceUrl = parseXiaohongshuUrl(body.url);
    const page = await fetchPage(sourceUrl);
    const recipe = await recognizeRecipe(page);

    const { data: recipeId, error } = await client.rpc("create_imported_recipe", {
      p_payload: {
        ...recipe,
        sourceUrl: page.finalUrl,
        attribution: `小红书用户笔记：${page.finalUrl}`,
      },
    });
    if (error) throw error;

    return jsonResponse({ recipeId, title: recipe.title });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const status =
      message.includes("请先登录") || message.includes("Authentication")
        ? 401
        : message.includes("链接") || message.includes("小红书")
          ? 400
          : 502;
    return jsonResponse({ error: message }, status);
  }
});
