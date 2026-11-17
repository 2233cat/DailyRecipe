import {
  calculateExpiry,
  type ExpiryDateType,
  type ExpirySource,
  type StorageMethod,
} from "@cookcook/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Beef,
  BellRing,
  CalendarClock,
  Camera,
  Carrot,
  Check,
  ChevronLeft,
  ChevronRight,
  CookingPot,
  Copy,
  CupSoda,
  LoaderCircle,
  Package,
  Pencil,
  Plus,
  Refrigerator,
  Save,
  ShoppingBasket,
  Trash2,
  TriangleAlert,
  UtensilsCrossed,
  Wheat,
  X,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../auth/auth-context";
import { enableNativePush, isNativePlatform } from "../../../lib/native";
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
import {
  daysUntilExpiry,
  formatPantryQuantity,
  PANTRY_SECTIONS,
  PANTRY_USAGE_FRACTIONS,
  remainingAfterUsage,
  resolvePantrySection,
  type PantrySectionId,
} from "../model/pantry-view";
import { useRestockList } from "../model/restock-list";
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

const sectionIcons: Record<PantrySectionId, LucideIcon> = {
  meat: Beef,
  produce: Carrot,
  drinks: CupSoda,
  grains: Wheat,
  prepared: CookingPot,
  condiments: UtensilsCrossed,
  other: Package,
};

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

function storageLabel(storage: StorageMethod) {
  if (storage === "ambient") return "常温";
  if (storage === "frozen") return "冷冻";
  return "冷藏";
}

function lotName(lot: PantryLotRecord) {
  return lot.ingredientNameZh || lot.ingredientNameEn;
}

function lotInput(lot: PantryLotRecord, quantity: number): PantryLotInput {
  return {
    ingredientId: lot.ingredientId,
    quantity,
    unit: lot.unit,
    storageMethod: lot.storageMethod,
    purchasedOn: lot.purchasedOn,
    openedOn: lot.openedOn,
    printedExpiryDate: lot.printedExpiryDate,
    actualExpiryDate: lot.actualExpiryDate,
    expirySource: lot.expirySource,
    expiryDateType: lot.expiryDateType,
    notes: lot.notes,
  };
}

function expiryStatus(lot: PantryLotRecord) {
  const days = daysUntilExpiry(lot.actualExpiryDate, today());
  if (days < 0) return { urgent: true, label: "已过期" };
  if (days === 0) return { urgent: true, label: "今天到期" };
  return { urgent: days <= 3, label: `${days} 天到期` };
}

function Sheet({
  children,
  label,
  onClose,
}: {
  children: ReactNode;
  label: string;
  onClose: () => void;
}) {
  return (
    <div
      className={styles.sheetBackdrop}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className={styles.sheet}>{children}</section>
    </div>
  );
}

export function PantryPage() {
  const { configured, user } = useAuth();
  const locale = useCatalogStore((state) => state.locale);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<PantryFormState>(emptyForm);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [entryOpen, setEntryOpen] = useState(false);
  const [entryStep, setEntryStep] = useState<"choices" | "manual">("choices");
  const [usageLot, setUsageLot] = useState<PantryLotRecord | null>(null);
  const [exhaustedLot, setExhaustedLot] = useState<PantryLotRecord | null>(null);
  const [restockOpen, setRestockOpen] = useState(false);
  const [restockStatus, setRestockStatus] = useState<string | null>(null);
  const [notificationStatus, setNotificationStatus] = useState<"idle" | "enabled" | "denied">(
    "idle",
  );
  const nativePlatform = isNativePlatform();
  const restockItems = useRestockList((state) => state.items);
  const addRestockItem = useRestockList((state) => state.addItem);
  const removeRestockItem = useRestockList((state) => state.removeItem);
  const clearRestockList = useRestockList((state) => state.clear);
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
      setEntryOpen(false);
      setEntryStep("choices");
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
  const consumeMutation = useMutation({
    mutationFn: ({ lot, remaining }: { lot: PantryLotRecord; remaining: number }) =>
      updatePantryLot(lot.id, lotInput(lot, remaining)),
    onSuccess: async () => {
      setUsageLot(null);
      await queryClient.invalidateQueries({ queryKey: lotsKey });
    },
    onError: (error) => setErrorMessage(error instanceof Error ? error.message : String(error)),
  });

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
  const groupedLots = useMemo(() => {
    const groups = new Map<PantrySectionId, PantryLotRecord[]>();
    for (const lot of lotsQuery.data ?? []) {
      const section = resolvePantrySection(lot.ingredientCategory, lotName(lot));
      const existing = groups.get(section) ?? [];
      existing.push(lot);
      groups.set(section, existing);
    }
    return PANTRY_SECTIONS.map((section) => ({
      ...section,
      lots: (groups.get(section.id) ?? []).sort(
        (left, right) =>
          daysUntilExpiry(left.actualExpiryDate, today()) -
          daysUntilExpiry(right.actualExpiryDate, today()),
      ),
    })).filter((section) => section.lots.length > 0);
  }, [lotsQuery.data]);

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

  const openEntry = () => {
    setForm(emptyForm());
    setErrorMessage(null);
    setEntryStep("choices");
    setEntryOpen(true);
  };

  const openEdit = (lot: PantryLotRecord) => {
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
    setEntryStep("manual");
    setEntryOpen(true);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const quantity = Number(form.quantity);
    if (!form.ingredientId || !Number.isFinite(quantity) || quantity <= 0 || !form.unit) {
      setErrorMessage("请填写完整的食材、数量和单位。");
      return;
    }
    const actualExpiryDate =
      form.userExpiryDate || form.printedExpiryDate || expiryDecision.expiresOn;
    if (!actualExpiryDate) {
      setErrorMessage("请填写到期日。");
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

  const applyUsageFraction = (fraction: number) => {
    if (!usageLot) return;
    const remaining = remainingAfterUsage(usageLot.quantity, fraction);
    if (remaining === 0) {
      setExhaustedLot(usageLot);
      setUsageLot(null);
      return;
    }
    consumeMutation.mutate({ lot: usageLot, remaining });
  };

  const restock = (lot: PantryLotRecord) => {
    addRestockItem({
      ingredientId: lot.ingredientId,
      name: lotName(lot),
      unit: lot.unit,
      quantity: lot.quantity,
    });
    deleteMutation.mutate(lot.id);
    setExhaustedLot(null);
    setRestockOpen(true);
    setRestockStatus("已加入购物清单");
  };

  const copyRestockList = async () => {
    const text = [
      "CookCook 购物清单",
      ...restockItems.map((item) => `- ${item.name} ${item.quantity} ${item.unit}`),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setRestockStatus("购物清单已复制");
    } catch {
      setRestockStatus("复制失败，请稍后重试");
    }
  };

  if (!configured || !user) {
    return (
      <div className={styles.state}>
        <Refrigerator aria-hidden="true" />
        <p>登录后管理冰箱库存。</p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>CookCook · Pantry</p>
          <h1>冰箱</h1>
        </div>
        <div className={styles.headerActions}>
          <button
            className={styles.restockButton}
            type="button"
            onClick={() => setRestockOpen(true)}
          >
            <ShoppingBasket aria-hidden="true" />
            清单
            {restockItems.length > 0 ? <b>{restockItems.length}</b> : null}
          </button>
          <button className={styles.addButton} type="button" onClick={openEntry}>
            <Plus aria-hidden="true" />
            录入
          </button>
        </div>
      </header>

      <section className={styles.reminderBar}>
        <BellRing aria-hidden="true" />
        <div>
          <strong>到期提醒</strong>
          <span>
            {notificationStatus === "enabled"
              ? "手机通知已开启"
              : notificationStatus === "denied"
                ? "通知权限未开启"
                : nativePlatform
                  ? "临期时通过手机通知提醒"
                  : "Android App 中通过系统通知提醒"}
          </span>
        </div>
        {nativePlatform ? (
          <button
            type="button"
            onClick={() => {
              void enableNativePush().then((enabled) =>
                setNotificationStatus(enabled ? "enabled" : "denied"),
              );
            }}
          >
            {notificationStatus === "enabled" ? "已开启" : "开启"}
          </button>
        ) : null}
      </section>

      {errorMessage ? <p className={styles.error}>{errorMessage}</p> : null}

      {lotsQuery.isLoading ? (
        <p className={styles.empty}>正在整理冰箱...</p>
      ) : groupedLots.length === 0 ? (
        <button className={styles.emptyCard} type="button" onClick={openEntry}>
          <Refrigerator aria-hidden="true" />
          <strong>冰箱里还没有食材</strong>
          <span>拍照识别电子订单，或手动录入第一份食材</span>
        </button>
      ) : (
        <div className={styles.sections}>
          {groupedLots.map((section) => {
            const Icon = sectionIcons[section.id];
            return (
              <section className={styles.section} key={section.id}>
                <header className={styles.sectionHead}>
                  <span>
                    <Icon aria-hidden="true" />
                    {section.label}
                  </span>
                  <small>{section.lots.length}</small>
                </header>
                <div className={styles.lotList}>
                  {section.lots.map((lot) => {
                    const expiry = expiryStatus(lot);
                    return (
                      <article className={styles.lotCard} key={lot.id}>
                        <div className={styles.foodVisual} data-section={section.id}>
                          <Icon aria-hidden="true" />
                        </div>
                        <div className={styles.lotBody}>
                          <div className={styles.lotTitleRow}>
                            <h2>{lotName(lot)}</h2>
                            <span className={styles.expiry} data-urgent={expiry.urgent}>
                              {expiry.urgent ? <TriangleAlert aria-hidden="true" /> : null}
                              {expiry.label}
                            </span>
                          </div>
                          <button
                            className={styles.quantityButton}
                            type="button"
                            onClick={() => setUsageLot(lot)}
                          >
                            <span>剩余</span>
                            <strong>
                              {formatPantryQuantity(lot.quantity)} {lot.unit}
                            </strong>
                            <ChevronRight aria-hidden="true" />
                          </button>
                          <div className={styles.lotMeta}>
                            <span>{storageLabel(lot.storageMethod)}</span>
                            <span>{lot.actualExpiryDate}</span>
                            <button
                              type="button"
                              aria-label={`调整 ${lotName(lot)}`}
                              onClick={() => openEdit(lot)}
                            >
                              <Pencil aria-hidden="true" />
                              调整
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {entryOpen ? (
        <Sheet
          label={entryStep === "manual" ? "手动录入食材" : "选择录入方式"}
          onClose={() => setEntryOpen(false)}
        >
          <header className={styles.sheetHead}>
            {entryStep === "manual" ? (
              <button type="button" onClick={() => setEntryStep("choices")}>
                <ChevronLeft aria-hidden="true" />
              </button>
            ) : (
              <span />
            )}
            <h2>{entryStep === "manual" ? (form.id ? "编辑食材" : "手动录入") : "录入食材"}</h2>
            <button type="button" aria-label="关闭" onClick={() => setEntryOpen(false)}>
              <X aria-hidden="true" />
            </button>
          </header>

          {entryStep === "choices" ? (
            <div className={styles.entryChoices}>
              <button
                type="button"
                onClick={() => {
                  setEntryOpen(false);
                  navigate("/pantry/import?source=order");
                }}
              >
                <span className={styles.entryIcon}>
                  <Camera aria-hidden="true" />
                </span>
                <span>
                  <strong>图片识别录入</strong>
                  <small>电子订单列表、购物小票或食材照片</small>
                  <em>推荐使用电子订单列表截图</em>
                </span>
                <ChevronRight aria-hidden="true" />
              </button>
              <button type="button" onClick={() => setEntryStep("manual")}>
                <span className={styles.entryIcon}>
                  <Plus aria-hidden="true" />
                </span>
                <span>
                  <strong>手动录入</strong>
                  <small>选择食材并填写数量、存储方式和到期日</small>
                </span>
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
          ) : (
            <form className={styles.form} onSubmit={submit}>
              <label>
                <span>食材</span>
                <select
                  required
                  value={form.ingredientId}
                  onChange={(event) => chooseIngredient(event.target.value)}
                >
                  <option value="" disabled>
                    选择食材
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
                  <span>数量</span>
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
                  <span>单位</span>
                  <input
                    required
                    value={form.unit}
                    onChange={(event) => updateForm("unit", event.target.value)}
                  />
                </label>
              </div>
              <label>
                <span>存储方式</span>
                <select
                  value={form.storageMethod}
                  onChange={(event) =>
                    updateForm("storageMethod", event.target.value as StorageMethod)
                  }
                >
                  <option value="refrigerated">冷藏</option>
                  <option value="frozen">冷冻</option>
                  <option value="ambient">常温</option>
                </select>
              </label>
              <div className={styles.fieldRow}>
                <label>
                  <span>购买日期</span>
                  <input
                    required
                    type="date"
                    value={form.purchasedOn}
                    onChange={(event) => updateForm("purchasedOn", event.target.value)}
                  />
                </label>
                <label>
                  <span>开封日期</span>
                  <input
                    type="date"
                    value={form.openedOn}
                    onChange={(event) => updateForm("openedOn", event.target.value)}
                  />
                </label>
              </div>
              <div className={styles.fieldRow}>
                <label>
                  <span>包装到期日</span>
                  <input
                    type="date"
                    value={form.printedExpiryDate}
                    onChange={(event) => updateForm("printedExpiryDate", event.target.value)}
                  />
                </label>
                <label>
                  <span>实际到期日</span>
                  <input
                    type="date"
                    value={form.userExpiryDate}
                    onChange={(event) => updateForm("userExpiryDate", event.target.value)}
                  />
                </label>
              </div>
              <div className={styles.estimate}>
                <CalendarClock aria-hidden="true" />
                <span>预计到期日</span>
                <strong>{expiryDecision.expiresOn ?? "—"}</strong>
              </div>
              <label>
                <span>备注</span>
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
                  {saveMutation.isPending ? (
                    <LoaderCircle className={styles.spin} />
                  ) : (
                    <Save aria-hidden="true" />
                  )}
                  保存
                </button>
                {form.id ? (
                  <button
                    className={styles.secondaryButton}
                    type="button"
                    onClick={() => setForm(emptyForm())}
                  >
                    <X aria-hidden="true" />
                    清空
                  </button>
                ) : null}
              </div>
            </form>
          )}
        </Sheet>
      ) : null}

      {usageLot ? (
        <Sheet label="记录食材使用量" onClose={() => setUsageLot(null)}>
          <header className={styles.sheetHead}>
            <span />
            <h2>使用食材</h2>
            <button type="button" aria-label="关闭" onClick={() => setUsageLot(null)}>
              <X aria-hidden="true" />
            </button>
          </header>
          <div className={styles.usageBody}>
            <div>
              <p>{lotName(usageLot)}</p>
              <strong>
                当前剩余 {formatPantryQuantity(usageLot.quantity)} {usageLot.unit}
              </strong>
            </div>
            <p className={styles.usageHint}>选择本次使用量</p>
            <div className={styles.fractionGrid}>
              {PANTRY_USAGE_FRACTIONS.map((fraction) => {
                const remaining = remainingAfterUsage(usageLot.quantity, fraction.value);
                return (
                  <button
                    type="button"
                    key={fraction.label}
                    disabled={consumeMutation.isPending}
                    onClick={() => applyUsageFraction(fraction.value)}
                  >
                    <strong>{fraction.label}</strong>
                    <small>
                      {remaining === 0
                        ? "将用完"
                        : `剩 ${formatPantryQuantity(remaining)} ${usageLot.unit}`}
                    </small>
                  </button>
                );
              })}
            </div>
          </div>
        </Sheet>
      ) : null}

      {exhaustedLot ? (
        <Sheet label="食材已经用完" onClose={() => setExhaustedLot(null)}>
          <header className={styles.sheetHead}>
            <span />
            <h2>食材已用完</h2>
            <button type="button" aria-label="关闭" onClick={() => setExhaustedLot(null)}>
              <X aria-hidden="true" />
            </button>
          </header>
          <div className={styles.exhaustedBody}>
            <div className={styles.doneIcon}>
              <Check aria-hidden="true" />
            </div>
            <h3>{lotName(exhaustedLot)}</h3>
            <p>库存已记为零，接下来要删除还是加入续购清单？</p>
            <button
              type="button"
              className={styles.restockAction}
              onClick={() => restock(exhaustedLot)}
            >
              <ShoppingBasket aria-hidden="true" />
              加入购物清单
            </button>
            <button
              type="button"
              className={styles.deleteAction}
              onClick={() => {
                deleteMutation.mutate(exhaustedLot.id);
                setExhaustedLot(null);
              }}
            >
              <Trash2 aria-hidden="true" />
              删除库存
            </button>
          </div>
        </Sheet>
      ) : null}

      {restockOpen ? (
        <Sheet label="购物清单" onClose={() => setRestockOpen(false)}>
          <header className={styles.sheetHead}>
            <span />
            <h2>购物清单</h2>
            <button type="button" aria-label="关闭" onClick={() => setRestockOpen(false)}>
              <X aria-hidden="true" />
            </button>
          </header>
          {restockItems.length === 0 ? (
            <p className={styles.restockEmpty}>购物清单还是空的。</p>
          ) : (
            <>
              <div className={styles.restockList}>
                {restockItems.map((item) => (
                  <div key={item.ingredientId}>
                    <span>
                      <strong>{item.name}</strong>
                      <small>
                        {item.quantity} {item.unit}
                      </small>
                    </span>
                    <button
                      type="button"
                      aria-label={`移除 ${item.name}`}
                      onClick={() => removeRestockItem(item.ingredientId)}
                    >
                      <X aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
              <div className={styles.restockActions}>
                <button type="button" onClick={() => clearRestockList()}>
                  清空
                </button>
                <button type="button" onClick={() => void copyRestockList()}>
                  <Copy aria-hidden="true" />
                  复制清单
                </button>
              </div>
            </>
          )}
          {restockStatus ? <p className={styles.restockStatus}>{restockStatus}</p> : null}
        </Sheet>
      ) : null}
    </div>
  );
}
