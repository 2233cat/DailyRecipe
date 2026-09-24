import type { RecipeCatalogItem } from "@cookcook/domain";
import { RecipeCard } from "@cookcook/recipe-card";
import { Pin, Share2, X } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useCatalogStore } from "../recipes/model/catalog-store";
import { trackEvent } from "../../lib/monitoring";
const ShareModal = lazy(() =>
  import("./ShareModal").then((module) => ({ default: module.ShareModal })),
);
import styles from "./PinnedTray.module.css";

export interface PinnedTrayProps {
  items: RecipeCatalogItem[];
  onRemove: (recipeId: string) => void;
}

export function PinnedTray({ items, onRemove }: PinnedTrayProps) {
  const locale = useCatalogStore((state) => state.locale);
  const [preview, setPreview] = useState<RecipeCatalogItem | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  if (items.length === 0) return null;

  return (
    <>
      <section className={styles.tray} aria-label={locale === "en" ? "Pinned menu" : "菜单图钉区"}>
        <header className={styles.head}>
          <span>
            <Pin aria-hidden="true" />
            {locale === "en" ? "Pinned menu" : "菜单"} {items.length}/5
          </span>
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
        </header>
        <div className={styles.items}>
          {items.map((item) => (
            <div className={styles.thumb} key={item.id}>
              <button type="button" onClick={() => setPreview(item)}>
                <RecipeCard recipe={item.card} interactive={false} />
              </button>
              <button
                className={styles.remove}
                type="button"
                aria-label={
                  locale === "en" ? `Remove ${item.card.title}` : `移出 ${item.card.title}`
                }
                onClick={() => onRemove(item.id)}
              >
                <X aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {preview ? (
        <div className={styles.previewBackdrop} role="dialog" aria-modal="true">
          <div className={styles.previewModal}>
            <button
              className={styles.close}
              type="button"
              aria-label={locale === "en" ? "Close" : "关闭"}
              onClick={() => setPreview(null)}
            >
              <X aria-hidden="true" />
            </button>
            <RecipeCard recipe={preview.card} />
          </div>
        </div>
      ) : null}

      {shareOpen ? (
        <Suspense fallback={null}>
          <ShareModal items={items} locale={locale} onClose={() => setShareOpen(false)} />
        </Suspense>
      ) : null}
    </>
  );
}
