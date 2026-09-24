import { createClient } from "npm:@supabase/supabase-js@2";
import { encodeBase64 } from "https://deno.land/std@0.224.0/encoding/base64.ts";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { normalizePantryExtraction, PantryExtractionSchema } from "../_shared/pantry-contracts.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const extractionPrompt = `
You extract evidence from pantry product photos. Return JSON only:
{"items":[{"rawName":"","ingredientHint":null,"quantity":null,"unit":null,"netContent":null,
"storageHint":null,"productionDate":null,"expiryDate":null,"shelfLifeText":null,
"dateType":"unknown","confidence":0.0,"needsReview":true,"boundingBox":null}]}
Rules:
- Never guess an invisible date. Use null.
- Distinguish production date, best-before date and use-by date.
- storageHint must be ambient, refrigerated, frozen or null.
- dateType must be production, best_before, use_by or unknown.
- Set needsReview=true when text or dates are unclear.
`.trim();

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function extractJson(content: string) {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(content);
  return JSON.parse((fenced?.[1] ?? content).trim());
}

async function mockExtraction(imageCount: number) {
  return {
    items: Array.from({ length: Math.max(1, imageCount) }, (_, index) => ({
      rawName: index === 0 ? "示例纯牛奶" : `示例食材 ${index + 1}`,
      ingredientHint: index === 0 ? "牛奶" : null,
      quantity: 1,
      unit: index === 0 ? "盒" : null,
      netContent: null,
      storageHint: index === 0 ? "refrigerated" : null,
      productionDate: null,
      expiryDate: null,
      shelfLifeText: null,
      dateType: "unknown",
      confidence: 0.92,
      needsReview: false,
      boundingBox: null,
    })),
  };
}

async function runOcr(dataUrls: string[]) {
  const endpoint = Deno.env.get("OCR_ENDPOINT");
  if (!endpoint) return null;
  const apiKey = Deno.env.get("OCR_API_KEY");
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    },
    body: JSON.stringify({ images: dataUrls }),
  });
  if (!response.ok) return null;
  const payload = await response.json();
  return typeof payload.text === "string" ? payload.text : null;
}

function crossCheckOcr(
  items: ReturnType<typeof normalizePantryExtraction>,
  ocrText: string | null,
) {
  if (!ocrText) return items;
  const dates = [...ocrText.matchAll(/\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/g)].map((match) =>
    match[0].replace(/[/.]/g, "-"),
  );
  return items.map((item) => {
    if (!item.expiryDate || dates.includes(item.expiryDate)) return item;
    const reviewReasons = [...item.reviewReasons, "ocr_date_mismatch"];
    return { ...item, needsReview: true, reviewReasons };
  });
}

async function deepSeekExtraction(dataUrls: string[], ocrText: string | null) {
  const apiKey =
    Deno.env.get("API_KEY") ?? Deno.env.get("DEEPSEEK_API_KEY") ?? Deno.env.get("DEEPSEEK_KEY");
  if (!apiKey) throw new Error("API_KEY is not configured");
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
        { role: "system", content: extractionPrompt },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `分析这些食材包装照片并返回结构化证据。${ocrText ? ` OCR 辅助文本：${ocrText}` : ""}`,
            },
            ...dataUrls.map((url) => ({ type: "image_url", image_url: { url } })),
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Vision provider failed: ${response.status} ${await response.text()}`);
  }

  const payload = await response.json();
  const content = payload.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new Error("Vision provider returned no content");
  return extractJson(content);
}

serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const authorization = request.headers.get("Authorization");
    if (!supabaseUrl || !anonKey || !authorization) {
      return jsonResponse({ error: "Missing Supabase authorization context" }, 401);
    }

    const client = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
    });
    const {
      data: { user },
    } = await client.auth.getUser();
    if (!user) return jsonResponse({ error: "Authentication is required" }, 401);

    const { sessionId } = await request.json();
    if (typeof sessionId !== "string") {
      return jsonResponse({ error: "sessionId is required" }, 400);
    }

    const { data: session, error: sessionError } = await client
      .from("pantry_import_sessions")
      .select("id, image_object_keys, status")
      .eq("id", sessionId)
      .single();
    if (sessionError || !session) {
      return jsonResponse({ error: sessionError?.message ?? "Import session not found" }, 404);
    }

    await client
      .from("pantry_import_sessions")
      .update({ status: "analyzing", error_message: null })
      .eq("id", sessionId);

    const dataUrls: string[] = [];
    for (const objectKey of session.image_object_keys ?? []) {
      const { data: blob, error: downloadError } = await client.storage
        .from("pantry-imports")
        .download(objectKey);
      if (downloadError || !blob) throw downloadError ?? new Error("Image download failed");
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const mime = blob.type || "image/jpeg";
      dataUrls.push(`data:${mime};base64,${encodeBase64(bytes)}`);
    }

    const provider = Deno.env.get("VISION_PROVIDER") ?? "deepseek";
    const ocrText = await runOcr(dataUrls);
    const rawExtraction =
      provider === "mock"
        ? await mockExtraction(dataUrls.length)
        : await deepSeekExtraction(dataUrls, ocrText);

    const extraction = PantryExtractionSchema.parse(rawExtraction);
    const normalized = crossCheckOcr(normalizePantryExtraction(extraction), ocrText);

    await client.from("pantry_import_items").delete().eq("session_id", sessionId);
    const { error: insertError } = await client.from("pantry_import_items").insert(
      normalized.map((item) => ({
        session_id: sessionId,
        raw_name: item.rawName,
        ingredient_hint: item.ingredientHint,
        quantity: item.quantity,
        unit: item.unit,
        net_content: item.netContent,
        storage_hint: item.storageHint,
        production_date: item.productionDate,
        extracted_expiry_date: item.expiryDate,
        shelf_life_text: item.shelfLifeText,
        date_type: item.dateType,
        confidence: item.confidence,
        needs_review: item.needsReview,
        review_reasons: item.reviewReasons,
        bounding_box: item.boundingBox,
        raw_payload: item,
      })),
    );
    if (insertError) throw insertError;

    await client
      .from("pantry_import_sessions")
      .update({
        status: "ready",
        model_provider: provider,
        model_name:
          provider === "mock"
            ? "mock-vision"
            : (Deno.env.get("DEEPSEEK_MODEL") ?? "deepseek-flash"),
        model_version: "1",
      })
      .eq("id", sessionId);

    return jsonResponse({ items: normalized });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return jsonResponse({ error: message }, 502);
  }
});
