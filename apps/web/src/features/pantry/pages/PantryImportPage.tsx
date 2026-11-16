import type { ExpiryDateType, ExpirySource, StorageMethod } from "@cookcook/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, CheckCircle2, Images, LoaderCircle, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../../../auth/auth-context";
import { trackEvent } from "../../../lib/monitoring";
import { capturePantryPhoto, isNativePlatform, pickPantryPhoto } from "../../../lib/native";
import { useCatalogStore } from "../../recipes/model/catalog-store";
import {
  analyzePantryImport,
  confirmPantryImport,
  createPantryImportSession,
  listIngredients,
  listPantryImportItems,
  listPantryImportSessions,
  uploadPantryImportImage,
  type PantryImportItemRecord,
} from "../api/pantry-repository";
import styles from "./PantryImportPage.module.css";

interface DraftItem {
  ingredientId: string;
  quantity: string;
  unit: string;
  storageMethod: StorageMethod;
  expiryDate: string;
  status: "pending" | "rejected";
}

function normalize(value: string) {
  return value.normalize("NFKC").toLocaleLowerCase().replace(/\s+/g, "");
}

export function PantryImportPage() {
  const { configured, user } = useAuth();
  const locale = useCatalogStore((state) => state.locale);
  const queryClient = useQueryClient();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, DraftItem>>({});
  const [searchParams] = useSearchParams();
  const nativePlatform = isNativePlatform();
  const orderSource = searchParams.get("source") === "order";
  const ingredientsQuery = useQuery({
    queryKey: ["ingredients"],
    queryFn: listIngredients,
    enabled: configured && Boolean(user),
  });
  const sessionsQuery = useQuery({
    queryKey: ["pantry-import-sessions", user?.id ?? "guest"],
    queryFn: listPantryImportSessions,
    enabled: configured && Boolean(user),
  });
  const itemsQuery = useQuery({
    queryKey: ["pantry-import-items", sessionId],
    queryFn: () => listPantryImportItems(sessionId!),
    enabled: configured && Boolean(user) && Boolean(sessionId),
  });
  const createSession = useMutation({
    mutationFn: createPantryImportSession,
    onSuccess: async (session) => {
      setSessionId(session.id);
      await queryClient.invalidateQueries({
        queryKey: ["pantry-import-sessions", user?.id ?? "guest"],
      });
    },
  });
  const uploadImage = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) => uploadPantryImportImage(id, file),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["pantry-import-items", sessionId] });
    },
  });
  const analyze = useMutation({
    mutationFn: analyzePantryImport,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["pantry-import-items", sessionId] });
      await queryClient.invalidateQueries({
        queryKey: ["pantry-import-sessions", user?.id ?? "guest"],
      });
    },
  });
  const confirm = useMutation({
    mutationFn: async () => {
      if (!sessionId) throw new Error("Import session is required.");
      const items = Object.entries(drafts)
        .filter(([, draft]) => draft.status === "pending" && draft.ingredientId)
        .map(([importItemId, draft]) => ({
          importItemId,
          ingredientId: draft.ingredientId,
          quantity: Number(draft.quantity),
          unit: draft.unit,
          storageMethod: draft.storageMethod,
          purchasedOn: new Date().toISOString().slice(0, 10),
          actualExpiryDate: draft.expiryDate,
          expirySource: "user" as ExpirySource,
          expiryDateType: "use_by" as ExpiryDateType,
        }));
      if (items.length === 0) throw new Error("No items selected.");
      return confirmPantryImport(sessionId, items);
    },
    onSuccess: async (confirmedCount) => {
      trackEvent("pantry_import_confirmed", { itemCount: confirmedCount });
      await queryClient.invalidateQueries({ queryKey: ["pantry-lots", user?.id ?? "guest"] });
      await queryClient.invalidateQueries({
        queryKey: ["pantry-import-sessions", user?.id ?? "guest"],
      });
      setSessionId(null);
      setDrafts({});
    },
  });

  const ingredients = useMemo(() => ingredientsQuery.data ?? [], [ingredientsQuery.data]);
  const sessions = useMemo(() => sessionsQuery.data ?? [], [sessionsQuery.data]);
  const items = useMemo(() => itemsQuery.data ?? [], [itemsQuery.data]);

  useEffect(() => {
    const next: Record<string, DraftItem> = {};
    for (const item of items) {
      const search = normalize(`${item.rawName} ${item.ingredientHint ?? ""}`);
      const ingredient =
        ingredients.find((candidate) =>
          [candidate.nameZh, candidate.nameEn, ...candidate.aliases].some((name) => {
            const normalized = normalize(name);
            return normalized && (search.includes(normalized) || normalized.includes(search));
          }),
        ) ?? null;
      next[item.id] = {
        ingredientId: item.ingredientId ?? ingredient?.id ?? "",
        quantity: String(item.quantity ?? 1),
        unit: item.unit ?? ingredient?.defaultUnit ?? "",
        storageMethod: item.storageHint ?? ingredient?.defaultStorage ?? "refrigerated",
        expiryDate: item.expiryDate ?? "",
        status: item.status === "rejected" ? "rejected" : "pending",
      };
    }
    setDrafts(next);
  }, [ingredients, items]);

  const activeSession = useMemo(
    () => sessions.find((session) => session.id === sessionId) ?? null,
    [sessionId, sessions],
  );

  if (!configured || !user) {
    return (
      <p className={styles.state}>
        {locale === "en" ? "Sign in to import pantry photos." : "登录后使用拍照入库。"}
      </p>
    );
  }

  const uploadFiles = async (files: File[]) => {
    if (!files.length) return;
    const id = sessionId ?? (await createSession.mutateAsync()).id;
    for (const file of files) {
      await uploadImage.mutateAsync({ id, file });
    }
    await analyze.mutateAsync(id);
    trackEvent("pantry_import_analyzed", { imageCount: files.length });
  };

  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    await uploadFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  };

  const handleNativePhoto = async (source: "camera" | "photos") => {
    const file = source === "camera" ? await capturePantryPhoto() : await pickPantryPhoto();
    if (file) await uploadFiles([file]);
  };

  const updateDraft = <Key extends keyof DraftItem>(
    id: string,
    key: Key,
    value: DraftItem[Key],
  ) => {
    setDrafts((current) => ({ ...current, [id]: { ...current[id]!, [key]: value } }));
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>CookCook · Vision import</p>
          <h1>{locale === "en" ? "Pantry photo import" : "拍照入库"}</h1>
        </div>
        {nativePlatform ? (
          <div className={styles.nativeActions}>
            <button
              type="button"
              disabled={createSession.isPending || uploadImage.isPending || analyze.isPending}
              onClick={() => void handleNativePhoto("camera")}
            >
              <Camera aria-hidden="true" />
              {locale === "en" ? "Camera" : "拍照"}
            </button>
            <button
              type="button"
              disabled={createSession.isPending || uploadImage.isPending || analyze.isPending}
              onClick={() => void handleNativePhoto("photos")}
            >
              <Images aria-hidden="true" />
              {locale === "en" ? "Photos" : "相册"}
            </button>
          </div>
        ) : (
          <label className={styles.uploadButton}>
            {createSession.isPending || uploadImage.isPending || analyze.isPending ? (
              <LoaderCircle className={styles.spin} aria-hidden="true" />
            ) : (
              <Camera aria-hidden="true" />
            )}
            <span>{locale === "en" ? "Choose photos" : "选择图片 / 订单截图"}</span>
            <input
              accept="image/*"
              capture="environment"
              multiple
              type="file"
              onChange={handleFiles}
            />
          </label>
        )}
      </header>

      <div className={styles.sourceHint} data-recommended={orderSource}>
        <Camera aria-hidden="true" />
        <div>
          <strong>推荐上传电子购物订单列表截图</strong>
          <span>也支持购物小票和全部食材照片，识别后会先进入确认页，不会直接写入库存。</span>
        </div>
      </div>

      {activeSession ? (
        <p className={styles.sessionStatus}>
          {activeSession.status} · {activeSession.imageObjectKeys.length} image(s)
        </p>
      ) : null}
      {analyze.error ? <p className={styles.error}>{String(analyze.error)}</p> : null}

      <section className={styles.items} aria-busy={itemsQuery.isLoading}>
        {items.length === 0 ? (
          <p className={styles.empty}>
            {locale === "en"
              ? "Upload product photos to create recognition drafts."
              : "上传包装照片后生成识别草稿。"}
          </p>
        ) : (
          items.map((item) => (
            <DraftCard
              key={item.id}
              item={item}
              draft={drafts[item.id]}
              ingredients={ingredients}
              onChange={updateDraft}
            />
          ))
        )}
      </section>

      {items.length > 0 ? (
        <button
          className={styles.confirmButton}
          disabled={confirm.isPending}
          type="button"
          onClick={() => confirm.mutate()}
        >
          {confirm.isPending ? <LoaderCircle className={styles.spin} /> : <CheckCircle2 />}
          {locale === "en" ? "Confirm selected" : "确认选中项"}
        </button>
      ) : null}
    </div>
  );
}

function DraftCard({
  item,
  draft,
  ingredients,
  onChange,
}: {
  item: PantryImportItemRecord;
  draft?: DraftItem;
  ingredients: Array<{ id: string; nameZh: string; nameEn: string }>;
  onChange: <Key extends keyof DraftItem>(id: string, key: Key, value: DraftItem[Key]) => void;
}) {
  if (!draft) return null;

  return (
    <article className={styles.itemCard} data-review={item.needsReview}>
      <div className={styles.itemHead}>
        <div>
          <h2>{item.rawName}</h2>
          <p>
            {Math.round(item.confidence * 100)}% · {item.dateType}
          </p>
        </div>
        <label className={styles.include}>
          <input
            type="checkbox"
            checked={draft.status === "pending"}
            onChange={(event) =>
              onChange(item.id, "status", event.target.checked ? "pending" : "rejected")
            }
          />
        </label>
      </div>

      {item.needsReview ? (
        <p className={styles.review}>
          <Sparkles aria-hidden="true" />
          {item.reviewReasons.join(", ") || "needs review"}
        </p>
      ) : null}

      <label>
        <span>Ingredient</span>
        <select
          value={draft.ingredientId}
          onChange={(event) => onChange(item.id, "ingredientId", event.target.value)}
        >
          <option value="">Select ingredient</option>
          {ingredients.map((ingredient) => (
            <option key={ingredient.id} value={ingredient.id}>
              {ingredient.nameZh} / {ingredient.nameEn}
            </option>
          ))}
        </select>
      </label>

      <div className={styles.row}>
        <label>
          <span>Quantity</span>
          <input
            min="0.01"
            step="0.01"
            type="number"
            value={draft.quantity}
            onChange={(event) => onChange(item.id, "quantity", event.target.value)}
          />
        </label>
        <label>
          <span>Unit</span>
          <input
            value={draft.unit}
            onChange={(event) => onChange(item.id, "unit", event.target.value)}
          />
        </label>
      </div>

      <div className={styles.row}>
        <label>
          <span>Storage</span>
          <select
            value={draft.storageMethod}
            onChange={(event) =>
              onChange(item.id, "storageMethod", event.target.value as StorageMethod)
            }
          >
            <option value="refrigerated">Refrigerated</option>
            <option value="frozen">Frozen</option>
            <option value="ambient">Ambient</option>
          </select>
        </label>
        <label>
          <span>Expiry</span>
          <input
            type="date"
            value={draft.expiryDate}
            onChange={(event) => onChange(item.id, "expiryDate", event.target.value)}
          />
        </label>
      </div>
    </article>
  );
}
