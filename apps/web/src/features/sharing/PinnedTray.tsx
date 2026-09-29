import type { RecipeCatalogItem } from "@cookcook/domain";
import { RecipeCard } from "@cookcook/recipe-card";
import { ArrowLeft, ArrowRight, Pin, Share2, ShoppingBasket, X } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { useCatalogStore } from "../recipes/model/catalog-store";
import { trackEvent } from "../../lib/monitoring";
const ShareModal = lazy(() =>
  import("./ShareModal").then((module) => ({ default: module.ShareModal })),
);
const ShoppingListModal = lazy(() =>
  import("./ShoppingListModal").then((module) => ({ default: module.ShoppingListModal })),
);
import styles from "./PinnedTray.module.css";

export interface PinnedTrayProps {
  items: RecipeCatalogItem[];
}

export function PinnedTray({ items }: PinnedTrayProps) {
  const locale = useCatalogStore((state) => state.locale);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shoppingOpen, setShoppingOpen] = useState(false);
  const preview = previewIndex === null ? null : (items[previewIndex] ?? null);

  useEffect(() => {
    if (previewIndex === null) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPreviewIndex(null);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [previewIndex]);

  useEffect(() => {
    if (previewIndex === null) return;
    if (items.length === 0) setPreviewIndex(null);
    else if (previewIndex >= items.length) setPreviewIndex(items.length - 1);
  }, [items.length, previewIndex]);

  const movePreview = (direction: -1 | 1) => {
    if (items.length < 2 || previewIndex === null) return;
    setPreviewIndex((previewIndex + direction + items.length) % items.length);
  };

  if (items.length === 0) return null;

  return (
    <>
      <section className={styles.tray} aria-label={locale === "en" ? "Pinned menu" : "菜单图钉区"}>
        <header className={styles.head}>
          <span>
            <Pin aria-hidden="true" />
            {locale === "en" ? "Pinned menu" : "菜单"} {items.length}/5
          </span>
          <div className={styles.actions}>
            <button
              type="button"
              onClick={() => {
                trackEvent("shopping_list_open", { count: items.length });
                setShoppingOpen(true);
              }}
            >
              <ShoppingBasket aria-hidden="true" />
              {locale === "en" ? "Shopping list" : "采购清单"}
            </button>
            <button
              type="button"
              onClick={() => {
                trackEvent("share_menu_open", { count: items.length });
                setShareOpen(true);
              }}
            >
              <Share2 aria-hidden="true" />
              {locale === "en" ? "Share" : "分享菜单"}
            </button>
          </div>
        </header>
        <div className={styles.names}>
          {items.map((item, index) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={previewIndex === index}
              onClick={() => setPreviewIndex(index)}
            >
              {item.card.title}
            </button>
          ))}
        </div>
      </section>

      {preview ? (
        <div
          className={styles.previewBackdrop}
          role="dialog"
          aria-modal="true"
          onClick={(event) => {
            if (event.target === event.currentTarget) setPreviewIndex(null);
          }}
        >
          <div className={styles.previewModal} onClick={(event) => event.stopPropagation()}>
            <button
              className={styles.close}
              type="button"
              aria-label={locale === "en" ? "Close" : "关闭"}
              onClick={() => setPreviewIndex(null)}
            >
              <X aria-hidden="true" />
            </button>
            <div className={styles.previewPager}>
              <button
                className={styles.previous}
                type="button"
                aria-label={locale === "en" ? "Previous pinned recipe" : "上一张食谱卡"}
                disabled={items.length < 2}
                onClick={() => movePreview(-1)}
              >
                <ArrowLeft aria-hidden="true" />
              </button>
              <RecipeCard
                key={preview.id}
                recipe={preview.card}
                defaultFlipped
                className={styles.previewCard}
                data-testid="preview-card"
              />
              <button
                className={styles.next}
                type="button"
                aria-label={locale === "en" ? "Next pinned recipe" : "下一张食谱卡"}
                disabled={items.length < 2}
                onClick={() => movePreview(1)}
              >
                <ArrowRight aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {shareOpen ? (
        <Suspense fallback={null}>
          <ShareModal items={items} locale={locale} onClose={() => setShareOpen(false)} />
        </Suspense>
      ) : null}

      {shoppingOpen ? (
        <Suspense fallback={null}>
          <ShoppingListModal items={items} locale={locale} onClose={() => setShoppingOpen(false)} />
        </Suspense>
      ) : null}
    </>
  );
}
