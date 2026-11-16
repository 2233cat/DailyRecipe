import type {
  ExpiryDateType,
  ExpirySource,
  PantryRecommendationIngredient,
  StorageMethod,
} from "@cookcook/domain";
import { getSupabaseClient, isSupabaseConfigured } from "../../../lib/supabase";

export type PantryIngredient = PantryRecommendationIngredient;

export interface IngredientOption {
  id: string;
  nameZh: string;
  nameEn: string;
  aliases: string[];
  category: string;
  defaultUnit: string;
  defaultStorage: StorageMethod;
}

export interface ExpiryRuleRecord {
  id: string;
  ingredientId: string;
  storageMethod: StorageMethod;
  containerState: "sealed" | "opened";
  shelfLifeDays: number;
  source: string;
  version: string;
  isActive: boolean;
}

export interface PantryLotRecord {
  id: string;
  ingredientId: string;
  ingredientNameZh: string;
  ingredientNameEn: string;
  ingredientCategory: string;
  quantity: number;
  unit: string;
  storageMethod: StorageMethod;
  purchasedOn: string;
  openedOn: string | null;
  printedExpiryDate: string | null;
  actualExpiryDate: string;
  expirySource: ExpirySource;
  expiryDateType: ExpiryDateType;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PantryLotInput {
  ingredientId: string;
  quantity: number;
  unit: string;
  storageMethod: StorageMethod;
  purchasedOn: string;
  openedOn: string | null;
  printedExpiryDate: string | null;
  actualExpiryDate: string;
  expirySource: ExpirySource;
  expiryDateType: ExpiryDateType;
  notes: string | null;
}

interface IngredientRow {
  id: string;
  name_zh: string;
  name_en: string;
  aliases: string[] | null;
  category: string;
  default_unit: string;
  default_storage: StorageMethod;
}

interface ExpiryRuleRow {
  id: string;
  ingredient_id: string;
  storage_method: StorageMethod;
  container_state: "sealed" | "opened";
  shelf_life_days: number;
  source: string;
  version: string;
  is_active: boolean;
}

interface PantryLotRow {
  id: string;
  ingredient_id: string;
  quantity: number;
  unit: string;
  storage_method: StorageMethod;
  purchased_on: string;
  opened_on: string | null;
  printed_expiry_date: string | null;
  actual_expiry_date: string;
  expiry_source: ExpirySource;
  expiry_date_type: ExpiryDateType;
  notes: string | null;
  created_at: string;
  updated_at: string;
  ingredients:
    | { name_zh: string; name_en: string; category: string }
    | Array<{ name_zh: string; name_en: string; category: string }>
    | null;
}

interface PantryIngredientRow {
  ingredient_id: string;
  actual_expiry_date: string;
  ingredients:
    | { name_zh: string; name_en: string; aliases: string[] | null }
    | Array<{ name_zh: string; name_en: string; aliases: string[] | null }>
    | null;
}

async function getAuthenticatedClient() {
  if (!isSupabaseConfigured()) return null;

  const client = await getSupabaseClient();
  const {
    data: { user },
  } = await client.auth.getUser();

  return user ? client : null;
}

function mapPantryLot(row: PantryLotRow): PantryLotRecord {
  const ingredient = Array.isArray(row.ingredients) ? row.ingredients[0] : row.ingredients;
  return {
    id: row.id,
    ingredientId: row.ingredient_id,
    ingredientNameZh: ingredient?.name_zh ?? "",
    ingredientNameEn: ingredient?.name_en ?? "",
    ingredientCategory: ingredient?.category ?? "",
    quantity: Number(row.quantity),
    unit: row.unit,
    storageMethod: row.storage_method,
    purchasedOn: row.purchased_on,
    openedOn: row.opened_on,
    printedExpiryDate: row.printed_expiry_date,
    actualExpiryDate: row.actual_expiry_date,
    expirySource: row.expiry_source,
    expiryDateType: row.expiry_date_type,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listPantryIngredients(): Promise<PantryIngredient[]> {
  const client = await getAuthenticatedClient();
  if (!client) return [];

  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await client
    .from("pantry_lots")
    .select("ingredient_id, actual_expiry_date, ingredients(name_zh, name_en, aliases)")
    .gte("actual_expiry_date", today)
    .order("actual_expiry_date", { ascending: true });

  if (error) throw error;

  return ((data ?? []) as unknown as PantryIngredientRow[]).flatMap((row) => {
    const ingredient = Array.isArray(row.ingredients) ? row.ingredients[0] : row.ingredients;
    if (!ingredient) return [];

    return [
      {
        ingredientId: row.ingredient_id,
        expiresOn: row.actual_expiry_date,
        names: [ingredient.name_zh, ingredient.name_en, ...(ingredient.aliases ?? [])],
      },
    ];
  });
}

export async function listIngredients(): Promise<IngredientOption[]> {
  const client = await getAuthenticatedClient();
  if (!client) return [];

  const { data, error } = await client
    .from("ingredients")
    .select("id, name_zh, name_en, aliases, category, default_unit, default_storage")
    .order("name_zh");

  if (error) throw error;
  return ((data ?? []) as unknown as IngredientRow[]).map((row) => ({
    id: row.id,
    nameZh: row.name_zh,
    nameEn: row.name_en,
    aliases: row.aliases ?? [],
    category: row.category,
    defaultUnit: row.default_unit,
    defaultStorage: row.default_storage,
  }));
}

export async function listExpiryRules(): Promise<ExpiryRuleRecord[]> {
  const client = await getAuthenticatedClient();
  if (!client) return [];

  const { data, error } = await client
    .from("expiry_rules")
    .select(
      "id, ingredient_id, storage_method, container_state, shelf_life_days, source, version, is_active",
    )
    .eq("is_active", true);

  if (error) throw error;
  return ((data ?? []) as unknown as ExpiryRuleRow[]).map((row) => ({
    id: row.id,
    ingredientId: row.ingredient_id,
    storageMethod: row.storage_method,
    containerState: row.container_state,
    shelfLifeDays: row.shelf_life_days,
    source: row.source,
    version: row.version,
    isActive: row.is_active,
  }));
}

export async function listPantryLots(): Promise<PantryLotRecord[]> {
  const client = await getAuthenticatedClient();
  if (!client) return [];

  const { data, error } = await client
    .from("pantry_lots")
    .select(
      "id, ingredient_id, quantity, unit, storage_method, purchased_on, opened_on, printed_expiry_date, actual_expiry_date, expiry_source, expiry_date_type, notes, created_at, updated_at, ingredients(name_zh, name_en, category)",
    )
    .order("actual_expiry_date", { ascending: true });

  if (error) throw error;
  return ((data ?? []) as unknown as PantryLotRow[]).map(mapPantryLot);
}

export async function createPantryLot(input: PantryLotInput): Promise<void> {
  const client = await getAuthenticatedClient();
  if (!client) throw new Error("Authentication is required.");

  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) throw new Error("Authentication is required.");

  const { error } = await client.from("pantry_lots").insert({
    actual_expiry_date: input.actualExpiryDate,
    expiry_date_type: input.expiryDateType,
    expiry_source: input.expirySource,
    ingredient_id: input.ingredientId,
    notes: input.notes,
    opened_on: input.openedOn,
    printed_expiry_date: input.printedExpiryDate,
    purchased_on: input.purchasedOn,
    quantity: input.quantity,
    storage_method: input.storageMethod,
    unit: input.unit,
    user_id: user.id,
  });

  if (error) throw error;
}

export async function updatePantryLot(id: string, input: PantryLotInput): Promise<void> {
  const client = await getAuthenticatedClient();
  if (!client) throw new Error("Authentication is required.");

  const { error } = await client
    .from("pantry_lots")
    .update({
      actual_expiry_date: input.actualExpiryDate,
      expiry_date_type: input.expiryDateType,
      expiry_source: input.expirySource,
      ingredient_id: input.ingredientId,
      notes: input.notes,
      opened_on: input.openedOn,
      printed_expiry_date: input.printedExpiryDate,
      purchased_on: input.purchasedOn,
      quantity: input.quantity,
      storage_method: input.storageMethod,
      unit: input.unit,
    })
    .eq("id", id);

  if (error) throw error;
}

export async function deletePantryLot(id: string): Promise<void> {
  const client = await getAuthenticatedClient();
  if (!client) throw new Error("Authentication is required.");

  const { error } = await client.from("pantry_lots").delete().eq("id", id);
  if (error) throw error;
}
export interface PantryImportSessionRecord {
  id: string;
  status: string;
  imageObjectKeys: string[];
  modelProvider: string | null;
  modelName: string | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface PantryImportItemRecord {
  id: string;
  rawName: string;
  ingredientHint: string | null;
  ingredientId: string | null;
  quantity: number | null;
  unit: string | null;
  storageHint: StorageMethod | null;
  productionDate: string | null;
  expiryDate: string | null;
  shelfLifeText: string | null;
  dateType: ExpiryDateType;
  confidence: number;
  needsReview: boolean;
  reviewReasons: string[];
  status: string;
}

interface PantryImportSessionRow {
  id: string;
  status: string;
  image_object_keys: string[];
  model_provider: string | null;
  model_name: string | null;
  error_message: string | null;
  created_at: string;
}

interface PantryImportItemRow {
  id: string;
  raw_name: string;
  ingredient_hint: string | null;
  ingredient_id: string | null;
  quantity: number | null;
  unit: string | null;
  storage_hint: StorageMethod | null;
  production_date: string | null;
  extracted_expiry_date: string | null;
  shelf_life_text: string | null;
  date_type: ExpiryDateType;
  confidence: number;
  needs_review: boolean;
  review_reasons: string[];
  status: string;
}

export async function createPantryImportSession(): Promise<PantryImportSessionRecord> {
  const client = await getAuthenticatedClient();
  if (!client) throw new Error("Authentication is required.");
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) throw new Error("Authentication is required.");

  const { data, error } = await client
    .from("pantry_import_sessions")
    .insert({
      status: "draft",
      user_id: user.id,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    })
    .select("id, status, image_object_keys, model_provider, model_name, error_message, created_at")
    .single();
  if (error) throw error;
  return mapImportSession(data as unknown as PantryImportSessionRow);
}

export async function uploadPantryImportImage(
  sessionId: string,
  file: File,
): Promise<PantryImportSessionRecord> {
  const client = await getAuthenticatedClient();
  if (!client) throw new Error("Authentication is required.");
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) throw new Error("Authentication is required.");

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const objectKey = `${user.id}/${sessionId}/${crypto.randomUUID()}-${safeName}`;
  const { error: uploadError } = await client.storage
    .from("pantry-imports")
    .upload(objectKey, file, { contentType: file.type, upsert: false });
  if (uploadError) throw uploadError;

  const { data: current, error: readError } = await client
    .from("pantry_import_sessions")
    .select("image_object_keys")
    .eq("id", sessionId)
    .single();
  if (readError) throw readError;

  const { data, error } = await client
    .from("pantry_import_sessions")
    .update({
      status: "uploading",
      image_object_keys: [...(current.image_object_keys ?? []), objectKey],
    })
    .eq("id", sessionId)
    .select("id, status, image_object_keys, model_provider, model_name, error_message, created_at")
    .single();
  if (error) throw error;
  return mapImportSession(data as unknown as PantryImportSessionRow);
}

export async function listPantryImportSessions(): Promise<PantryImportSessionRecord[]> {
  const client = await getAuthenticatedClient();
  if (!client) return [];
  const { data, error } = await client
    .from("pantry_import_sessions")
    .select("id, status, image_object_keys, model_provider, model_name, error_message, created_at")
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) throw error;
  return ((data ?? []) as unknown as PantryImportSessionRow[]).map(mapImportSession);
}

export async function listPantryImportItems(sessionId: string): Promise<PantryImportItemRecord[]> {
  const client = await getAuthenticatedClient();
  if (!client) return [];
  const { data, error } = await client
    .from("pantry_import_items")
    .select(
      "id, raw_name, ingredient_hint, ingredient_id, quantity, unit, storage_hint, production_date, extracted_expiry_date, shelf_life_text, date_type, confidence, needs_review, review_reasons, status",
    )
    .eq("session_id", sessionId)
    .order("created_at");
  if (error) throw error;
  return ((data ?? []) as unknown as PantryImportItemRow[]).map(mapImportItem);
}

export async function analyzePantryImport(sessionId: string): Promise<PantryImportItemRecord[]> {
  const client = await getAuthenticatedClient();
  if (!client) throw new Error("Authentication is required.");
  const { data, error } = await client.functions.invoke("analyze-pantry", {
    body: { sessionId },
  });
  if (error) throw error;
  return listPantryImportItems(sessionId).then((items) => {
    if (items.length > 0) return items;
    const payloadItems = Array.isArray(data?.items) ? data.items : [];
    return payloadItems.map((item: Record<string, unknown>, index: number) => ({
      id: `draft-${index}`,
      rawName: String(item.rawName ?? ""),
      ingredientHint: item.ingredientHint ? String(item.ingredientHint) : null,
      ingredientId: null,
      quantity: typeof item.quantity === "number" ? item.quantity : null,
      unit: item.unit ? String(item.unit) : null,
      storageHint: (item.storageHint as StorageMethod | null) ?? null,
      productionDate: item.productionDate ? String(item.productionDate) : null,
      expiryDate: item.expiryDate ? String(item.expiryDate) : null,
      shelfLifeText: item.shelfLifeText ? String(item.shelfLifeText) : null,
      dateType: (item.dateType as ExpiryDateType | undefined) ?? "unknown",
      confidence: Number(item.confidence ?? 0),
      needsReview: Boolean(item.needsReview),
      reviewReasons: Array.isArray(item.reviewReasons) ? item.reviewReasons.map(String) : [],
      status: "pending",
    }));
  });
}

export async function updatePantryImportItem(
  itemId: string,
  patch: {
    rawName?: string;
    ingredientId?: string | null;
    quantity?: number | null;
    unit?: string | null;
    storageHint?: StorageMethod | null;
    expiryDate?: string | null;
    status?: "pending" | "confirmed" | "rejected";
  },
): Promise<void> {
  const client = await getAuthenticatedClient();
  if (!client) throw new Error("Authentication is required.");
  const { error } = await client
    .from("pantry_import_items")
    .update({
      raw_name: patch.rawName,
      ingredient_id: patch.ingredientId,
      quantity: patch.quantity,
      unit: patch.unit,
      storage_hint: patch.storageHint,
      extracted_expiry_date: patch.expiryDate,
      status: patch.status,
    })
    .eq("id", itemId);
  if (error) throw error;
}

export async function confirmPantryImport(
  sessionId: string,
  items: Array<{
    importItemId: string;
    ingredientId: string;
    quantity: number;
    unit: string;
    storageMethod: StorageMethod;
    purchasedOn: string;
    actualExpiryDate: string;
    expirySource: ExpirySource;
    expiryDateType: ExpiryDateType;
  }>,
): Promise<number> {
  const client = await getAuthenticatedClient();
  if (!client) throw new Error("Authentication is required.");
  const { data, error } = await client.rpc("confirm_pantry_import", {
    p_session_id: sessionId,
    p_items: items,
  });
  if (error) throw error;
  return typeof data === "number" ? data : 0;
}

function mapImportSession(row: PantryImportSessionRow): PantryImportSessionRecord {
  return {
    id: row.id,
    status: row.status,
    imageObjectKeys: row.image_object_keys ?? [],
    modelProvider: row.model_provider,
    modelName: row.model_name,
    errorMessage: row.error_message,
    createdAt: row.created_at,
  };
}

function mapImportItem(row: PantryImportItemRow): PantryImportItemRecord {
  return {
    id: row.id,
    rawName: row.raw_name,
    ingredientHint: row.ingredient_hint,
    ingredientId: row.ingredient_id,
    quantity: row.quantity === null ? null : Number(row.quantity),
    unit: row.unit,
    storageHint: row.storage_hint,
    productionDate: row.production_date,
    expiryDate: row.extracted_expiry_date,
    shelfLifeText: row.shelf_life_text,
    dateType: row.date_type,
    confidence: Number(row.confidence),
    needsReview: row.needs_review,
    reviewReasons: row.review_reasons ?? [],
    status: row.status,
  };
}
