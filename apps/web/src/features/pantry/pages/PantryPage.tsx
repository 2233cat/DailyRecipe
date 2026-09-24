import {
  calculateExpiry,
  type ExpiryDateType,
  type ExpirySource,
  type StorageMethod,
} from "@cookcook/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Camera, Pencil, Plus, Refrigerator, Save, Trash2, X } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../../auth/auth-context";
import { useCatalogStore } from "../../recipes/model/catalog-store";
import {
  createPantryLot,
  deletePantryLot,
  listExpiryRules,
  listIngredients,
  listPantryLots,
  updatePantryLot,
  type PantryLotInput,
  type PantryLotRecord,
} from "../api/pantry-repository";
import styles from "./PantryPage.module.css";

interface PantryFormState {
  id: string | null;
  ingredientId: string;
  quantity: string;
  unit: string;
  storageMethod: StorageMethod;
  purchasedOn: string;
  openedOn: string;
  printedExpiryDate: string;
  userExpiryDate: string;
  notes: string;
}

const today = () => new Date().toISOString().slice(0, 10);

function emptyForm(): PantryFormState {
  return {
    id: null,
    ingredientId: "",
    quantity: "1",
    unit: "",
    storageMethod: "refrigerated",
    purchasedOn: today(),
    openedOn: "",
    printedExpiryDate: "",
    userExpiryDate: "",
    notes: "",
  };
}

function storageLabel(storage: StorageMethod, locale: "zh-CN" | "en") {
  if (locale === "en") {
    return storage === "ambient" ? "Ambient" : storage === "frozen" ? "Frozen" : "Refrigerated";
  }
  return storage === "ambient" ? "常温" : storage === "frozen" ? "冷冻" : "冷藏";
}

function expiryLabel(lot: PantryLotRecord, locale: "zh-CN" | "en") {
  const decision = calculateExpiry({
    purchasedOn: lot.purchasedOn,
    userExpiryDate: lot.actualExpiryDate,
    storageMethod: lot.storageMethod,
    expiryRules: [],
    today: today(),
  });
  const days = decision.daysRemaining;
  if (days === null) return lot.actualExpiryDate;
  if (locale === "en") {
    if (days < 0) return `Expired ${Math.abs(days)}d ago`;
    if (days === 0) return "Expires today";
    return `${days}d left`;
  }
  if (days < 0) return `已过期 ${Math.abs(days)} 天`;
  if (days === 0) return "今天到期";
  return `剩余 ${days} 天`;
}

export function PantryPage() {
  const { configured, user } = useAuth();
  const locale = useCatalogStore((state) => state.locale);
  const queryClient = useQueryClient();
  const [form, setForm] = useState<PantryFormState>(emptyForm);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const lotsKey = ["pantry-lots", user?.id ?? "guest"] as const;
  const ingredientsQuery = useQuery({
    queryKey: ["ingredients"],
    queryFn: listIngredients,
    enabled: configured && Boolean(user),
  });
  const rulesQuery = useQuery({
    queryKey: ["expiry-rules"],
    queryFn: listExpiryRules,
    enabled: configured && Boolean(user),
  });
  const lotsQuery = useQuery({
    queryKey: lotsKey,
    queryFn: listPantryLots,
    enabled: configured && Boolean(user),
  });
  const saveMutation = useMutation({
    mutationFn: async (input: PantryLotInput) => {
      if (form.id) await updatePantryLot(form.id, input);
      else await createPantryLot(input);
    },
    onSuccess: async () => {
      setForm(emptyForm());
      setErrorMessage(null);
      await queryClient.invalidateQueries({ queryKey: lotsKey });
    },
    onError: (error) => setErrorMessage(error instanceof Error ? error.message : String(error)),
  });
  const deleteMutation = useMutation({
    mutationFn: deletePantryLot,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: lotsKey });
    },
    onError: (error) => setErrorMessage(error instanceof Error ? error.message : String(error)),
  });

  const copy =
    locale === "en"
      ? {
          title: "Pantry",
          formTitle: "Add pantry item",
          editTitle: "Edit pantry item",
          ingredient: "Ingredient",
          quantity: "Quantity",
          unit: "Unit",
          storage: "Storage",
          purchased: "Purchased",
          opened: "Opened",
          printedExpiry: "Printed expiry",
          actualExpiry: "Actual expiry",
          notes: "Notes",
          save: "Save",
          cancel: "Cancel",
          empty: "Your pantry is empty.",
          login: "Sign in to manage your pantry.",
          calculated: "Estimated expiry",
          delete: "Delete",
          edit: "Edit",
        }
      : {
          title: "冰箱",
          formTitle: "新增库存",
          editTitle: "编辑库存",
          ingredient: "食材",
          quantity: "数量",
          unit: "单位",
          storage: "存储",
          purchased: "购买日期",
          opened: "开封日期",
          printedExpiry: "包装到期日",
          actualExpiry: "实际到期日",
          notes: "备注",
          save: "保存",
          cancel: "取消",
          empty: "冰箱里还没有库存。",
          login: "登录后管理冰箱库存。",
          calculated: "预计到期日",
          delete: "删除",
          edit: "编辑",
        };

  const selectedRules = useMemo(
    () => (rulesQuery.data ?? []).filter((rule) => rule.ingredientId === form.ingredientId),
    [form.ingredientId, rulesQuery.data],
  );
  const expiryDecision = useMemo(
    () =>
      calculateExpiry({
        purchasedOn: form.purchasedOn,
        openedOn: form.openedOn || null,
        printedExpiryDate: form.printedExpiryDate || null,
        userExpiryDate: form.userExpiryDate || null,
        storageMethod: form.storageMethod,
        expiryRules: selectedRules,
        today: today(),
      }),
    [form, selectedRules],
  );

  const updateForm = <Key extends keyof PantryFormState>(key: Key, value: PantryFormState[Key]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const chooseIngredient = (ingredientId: string) => {
    const ingredient = ingredientsQuery.data?.find((item) => item.id === ingredientId);
    setForm((current) => ({
      ...current,
      ingredientId,
      unit: ingredient?.defaultUnit ?? current.unit,
      storageMethod: ingredient?.defaultStorage ?? current.storageMethod,
    }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const quantity = Number(form.quantity);
    if (!form.ingredientId || !Number.isFinite(quantity) || quantity <= 0 || !form.unit) {
      setErrorMessage(locale === "en" ? "Complete the required fields." : "请填写完整的必填项。");
      return;
    }

    const actualExpiryDate =
      form.userExpiryDate || form.printedExpiryDate || expiryDecision.expiresOn;
    if (!actualExpiryDate) {
      setErrorMessage(locale === "en" ? "An expiry date is required." : "请填写到期日。");
      return;
    }

    const expirySource: ExpirySource = form.userExpiryDate
      ? "user"
      : form.printedExpiryDate
        ? "printed"
        : "rule_estimated";
    const expiryDateType: ExpiryDateType = form.printedExpiryDate ? "best_before" : "use_by";

    saveMutation.mutate({
      ingredientId: form.ingredientId,
      quantity,
      unit: form.unit,
      storageMethod: form.storageMethod,
      purchasedOn: form.purchasedOn,
      openedOn: form.openedOn || null,
      printedExpiryDate: form.printedExpiryDate || null,
      actualExpiryDate,
      expirySource,
      expiryDateType,
      notes: form.notes || null,
    });
  };

  const edit = (lot: PantryLotRecord) => {
    setForm({
      id: lot.id,
      ingredientId: lot.ingredientId,
      quantity: String(lot.quantity),
      unit: lot.unit,
      storageMethod: lot.storageMethod,
      purchasedOn: lot.purchasedOn,
      openedOn: lot.openedOn ?? "",
      printedExpiryDate: lot.printedExpiryDate ?? "",
      userExpiryDate: lot.actualExpiryDate,
      notes: lot.notes ?? "",
    });
    setErrorMessage(null);
  };

  if (!configured || !user) {
    return (
      <div className={styles.state}>
        <Refrigerator aria-hidden="true" />
        <p>{copy.login}</p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>CookCook · Pantry</p>
          <h1>{copy.title}</h1>
        </div>
        <Link className={styles.importLink} to="/pantry/import">
          <Camera aria-hidden="true" />
          {locale === "en" ? "Photo import" : "拍照入库"}
        </Link>
      </header>

      <div className={styles.layout}>
        <form className={styles.form} onSubmit={submit}>
          <h2>{form.id ? copy.editTitle : copy.formTitle}</h2>
          <label>
            <span>{copy.ingredient}</span>
            <select
              required
              value={form.ingredientId}
              onChange={(event) => chooseIngredient(event.target.value)}
            >
              <option value="" disabled>
                {copy.ingredient}
              </option>
              {(ingredientsQuery.data ?? []).map((ingredient) => (
                <option key={ingredient.id} value={ingredient.id}>
                  {locale === "en" ? ingredient.nameEn : ingredient.nameZh}
                </option>
              ))}
            </select>
          </label>

          <div className={styles.fieldRow}>
            <label>
              <span>{copy.quantity}</span>
              <input
                min="0.01"
                required
                step="0.01"
                type="number"
                value={form.quantity}
                onChange={(event) => updateForm("quantity", event.target.value)}
              />
            </label>
            <label>
              <span>{copy.unit}</span>
              <input
                required
                value={form.unit}
                onChange={(event) => updateForm("unit", event.target.value)}
              />
            </label>
          </div>

          <label>
            <span>{copy.storage}</span>
            <select
              value={form.storageMethod}
              onChange={(event) => updateForm("storageMethod", event.target.value as StorageMethod)}
            >
              <option value="refrigerated">{storageLabel("refrigerated", locale)}</option>
              <option value="frozen">{storageLabel("frozen", locale)}</option>
              <option value="ambient">{storageLabel("ambient", locale)}</option>
            </select>
          </label>

          <div className={styles.fieldRow}>
            <label>
              <span>{copy.purchased}</span>
              <input
                required
                type="date"
                value={form.purchasedOn}
                onChange={(event) => updateForm("purchasedOn", event.target.value)}
              />
            </label>
            <label>
              <span>{copy.opened}</span>
              <input
                type="date"
                value={form.openedOn}
                onChange={(event) => updateForm("openedOn", event.target.value)}
              />
            </label>
          </div>

          <div className={styles.fieldRow}>
            <label>
              <span>{copy.printedExpiry}</span>
              <input
                type="date"
                value={form.printedExpiryDate}
                onChange={(event) => updateForm("printedExpiryDate", event.target.value)}
              />
            </label>
            <label>
              <span>{copy.actualExpiry}</span>
              <input
                type="date"
                value={form.userExpiryDate}
                onChange={(event) => updateForm("userExpiryDate", event.target.value)}
              />
            </label>
          </div>

          <div className={styles.estimate}>
            <CalendarClock aria-hidden="true" />
            <span>{copy.calculated}</span>
            <strong>{expiryDecision.expiresOn ?? "—"}</strong>
          </div>

          <label>
            <span>{copy.notes}</span>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(event) => updateForm("notes", event.target.value)}
            />
          </label>

          {errorMessage ? <p className={styles.error}>{errorMessage}</p> : null}

          <div className={styles.formActions}>
            <button
              className={styles.primaryButton}
              disabled={saveMutation.isPending}
              type="submit"
            >
              {form.id ? <Save aria-hidden="true" /> : <Plus aria-hidden="true" />}
              {copy.save}
            </button>
            {form.id ? (
              <button
                className={styles.secondaryButton}
                type="button"
                onClick={() => setForm(emptyForm())}
              >
                <X aria-hidden="true" />
                {copy.cancel}
              </button>
            ) : null}
          </div>
        </form>

        <section className={styles.list} aria-busy={lotsQuery.isLoading}>
          {lotsQuery.data?.length ? (
            lotsQuery.data.map((lot) => (
              <article className={styles.lotCard} key={lot.id}>
                <div className={styles.lotCardHead}>
                  <div>
                    <h2>{locale === "en" ? lot.ingredientNameEn : lot.ingredientNameZh}</h2>
                    <p>
                      {lot.quantity} {lot.unit} · {storageLabel(lot.storageMethod, locale)}
                    </p>
                  </div>
                  <span className={styles.expiry}>{expiryLabel(lot, locale)}</span>
                </div>
                <div className={styles.lotCardFoot}>
                  <span>{lot.actualExpiryDate}</span>
                  <div>
                    <button
                      aria-label={copy.edit}
                      title={copy.edit}
                      type="button"
                      onClick={() => edit(lot)}
                    >
                      <Pencil aria-hidden="true" />
                    </button>
                    <button
                      aria-label={copy.delete}
                      title={copy.delete}
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            locale === "en" ? "Delete this pantry item?" : "删除这条库存？",
                          )
                        ) {
                          deleteMutation.mutate(lot.id);
                        }
                      }}
                    >
                      <Trash2 aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <p className={styles.empty}>{copy.empty}</p>
          )}
        </section>
      </div>
    </div>
  );
}
