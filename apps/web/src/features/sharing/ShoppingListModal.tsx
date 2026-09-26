import { useQuery } from "@tanstack/react-query";
import {
  buildShoppingList,
  type ShoppingListEntry,
  type ShoppingListPantryItem,
  type RecipeCatalogItem,
} from "@cookcook/domain";
import { Check, Copy, LoaderCircle, Send, ShoppingBasket, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useAuth } from "../../auth/auth-context";
import { isNativePlatform, shareText } from "../../lib/native";
import { listPantryLots } from "../pantry/api/pantry-repository";
import { shoppingListToJson, shoppingListToText } from "./model/purchase-handoff";
import styles from "./ShoppingListModal.module.css";

export interface ShoppingListModalProps {
  items: RecipeCatalogItem[];
  locale: "zh-CN" | "en";
  onClose: () => void;
}

type ActionStatus = "idle" | "copied" | "shared" | "error";

function copyText(value: string) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(value);

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.append(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
  return Promise.resolve();
}

function stockLabel(entry: ShoppingListEntry) {
  return entry.pantryStocks.map((stock) => `${stock.quantity} ${stock.unit}`).join(" / ");
}

export function ShoppingListModal({ items, locale, onClose }: ShoppingListModalProps) {
  const { configured, user } = useAuth();
  const [checkedKeys, setCheckedKeys] = useState<Set<string>>(new Set());
  const [status, setStatus] = useState<ActionStatus>("idle");
  const pantryQuery = useQuery({
    queryKey: ["shopping-list-pantry", user?.id ?? "guest"],
    queryFn: listPantryLots,
    enabled: configured && Boolean(user),
  });
  const copy =
    locale === "en"
      ? {
          title: "Shopping list",
          eyebrow: "CookCook · Pantry comparison",
          close: "Close",
          buy: "To buy",
          pantry: "Already in pantry",
          optional: "Optional",
          recipes: "recipes",
          buyCount: "to buy",
          pantryCount: "covered",
          copyList: "Copy list",
          share: "Send to app",
          copyJson: "Copy JSON",
          copied: "List copied.",
          shared: "Opened the system share sheet.",
          error: "The list could not be shared.",
          empty: "No ingredients need purchasing.",
          guest: "Sign in to subtract confirmed pantry stock.",
        }
      : {
          title: "采购清单",
          eyebrow: "CookCook · 冰箱库存对比",
          close: "关闭",
          buy: "待购买",
          pantry: "冰箱已有",
          optional: "可选食材",
          recipes: "道菜谱",
          buyCount: "项待购",
          pantryCount: "项已有",
          copyList: "复制清单",
          share: "发送到外部应用",
          copyJson: "复制 JSON",
          copied: "清单已复制。",
          shared: "已打开系统分享面板。",
          error: "清单发送失败。",
          empty: "当前没有需要采购的食材。",
          guest: "登录后会扣除已确认的冰箱库存。",
        };

  const pantryItems = useMemo<ShoppingListPantryItem[]>(() => {
    const today = new Date().toISOString().slice(0, 10);
    const grouped = new Map<string, ShoppingListPantryItem>();

    for (const lot of pantryQuery.data ?? []) {
      if (lot.actualExpiryDate < today) continue;
      const existing = grouped.get(lot.ingredientId);
      const names = [lot.ingredientNameZh, lot.ingredientNameEn].filter(Boolean);
      const stock = { quantity: lot.quantity, unit: lot.unit };

      if (existing) {
        existing.names = [...new Set([...existing.names, ...names])];
        existing.stocks = [...(existing.stocks ?? []), stock];
      } else {
        grouped.set(lot.ingredientId, {
          ingredientId: lot.ingredientId,
          names,
          stocks: [stock],
        });
      }
    }

    return [...grouped.values()];
  }, [pantryQuery.data]);

  const list = useMemo(
    () =>
      buildShoppingList(
        items.map((item) => ({
          recipeId: item.id,
          title: item.card.title,
          servings: item.card.serves,
          ingredients: item.card.ingredients,
        })),
        pantryItems,
      ),
    [items, pantryItems],
  );
  const text = useMemo(
    () => shoppingListToText(list, locale, checkedKeys),
    [checkedKeys, list, locale],
  );
  const json = useMemo(() => shoppingListToJson(list, checkedKeys), [checkedKeys, list]);

  const toggleChecked = (key: string) => {
    setCheckedKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleCopy = async (value: string) => {
    try {
      await copyText(value);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  };

  const handleShare = async () => {
    setStatus("idle");
    try {
      if (isNativePlatform() || typeof navigator.share === "function") {
        await shareText(copy.title, text);
        setStatus("shared");
      } else {
        await copyText(text);
        setStatus("copied");
      }
    } catch {
      setStatus("error");
    }
  };

  const renderEntries = (entries: ShoppingListEntry[]) => (
    <ul className={styles.list}>
      {entries.map((entry) => (
        <li key={entry.key}>
          <label>
            <input
              type="checkbox"
              checked={checkedKeys.has(entry.key)}
              onChange={() => toggleChecked(entry.key)}
            />
            <span className={styles.check}>
              <Check aria-hidden="true" />
            </span>
            <span className={styles.entry}>
              <strong>{entry.name}</strong>
              <small>
                {entry.requirements
                  .map((requirement) => `${requirement.recipeTitle} · ${requirement.amount}`)
                  .join(" / ")}
              </small>
            </span>
            {stockLabel(entry) ? <em>{stockLabel(entry)}</em> : null}
          </label>
        </li>
      ))}
    </ul>
  );

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true" aria-label={copy.title}>
      <div className={styles.modal}>
        <header className={styles.header}>
          <div>
            <p>{copy.eyebrow}</p>
            <h2>{copy.title}</h2>
          </div>
          <button type="button" aria-label={copy.close} onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </header>

        <div className={styles.body}>
          <div className={styles.summary}>
            <span>
              <ShoppingBasket aria-hidden="true" />
              <strong>{list.recipes}</strong>
              {copy.recipes}
            </span>
            <span>
              <strong>{list.buyItems.length}</strong>
              {copy.buyCount}
            </span>
            <span>
              <strong>{list.pantryItems.length}</strong>
              {copy.pantryCount}
            </span>
          </div>

          {!user ? <p className={styles.notice}>{copy.guest}</p> : null}
          {pantryQuery.isLoading ? (
            <p className={styles.notice}>
              <LoaderCircle className={styles.spin} aria-hidden="true" />
            </p>
          ) : null}

          <section className={styles.section}>
            <header>
              <h3>{copy.buy}</h3>
              <span>{list.buyItems.length}</span>
            </header>
            {list.buyItems.length > 0 ? (
              renderEntries(list.buyItems)
            ) : (
              <p className={styles.empty}>{copy.empty}</p>
            )}
          </section>

          {list.pantryItems.length > 0 ? (
            <section className={styles.section}>
              <header>
                <h3>{copy.pantry}</h3>
                <span>{list.pantryItems.length}</span>
              </header>
              {renderEntries(list.pantryItems)}
            </section>
          ) : null}

          {list.optionalItems.length > 0 ? (
            <section className={styles.section}>
              <header>
                <h3>{copy.optional}</h3>
                <span>{list.optionalItems.length}</span>
              </header>
              {renderEntries(list.optionalItems)}
            </section>
          ) : null}
        </div>

        <footer className={styles.actions}>
          <span className={styles.status} role="status">
            {status === "copied" ? copy.copied : null}
            {status === "shared" ? copy.shared : null}
            {status === "error" ? copy.error : null}
          </span>
          <button type="button" onClick={() => void handleCopy(text)}>
            <Copy aria-hidden="true" />
            {copy.copyList}
          </button>
          <button type="button" onClick={() => void handleCopy(json)}>
            <Copy aria-hidden="true" />
            {copy.copyJson}
          </button>
          <button type="button" onClick={() => void handleShare()}>
            <Send aria-hidden="true" />
            {copy.share}
          </button>
        </footer>
      </div>
    </div>
  );
}
