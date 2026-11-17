import { RecipeCard } from "@cookcook/recipe-card";
import { useQuery } from "@tanstack/react-query";
import { LoaderCircle, Pin, Share2, ShoppingBasket, X } from "lucide-react";
import { lazy, Suspense, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { trackEvent } from "../../lib/monitoring";
import { listRecipesByIds } from "../recipes/api/recipe-repository";
import { useCatalogStore } from "../recipes/model/catalog-store";
import styles from "./MenuPage.module.css";

const ShareModal = lazy(() =>
  import("./ShareModal").then((module) => ({ default: module.ShareModal })),
);
const ShoppingListModal = lazy(() =>
  import("./ShoppingListModal").then((module) => ({ default: module.ShoppingListModal })),
);

export function MenuPage() {
  const locale = useCatalogStore((state) => state.locale);
  const pinnedRecipeIds = useCatalogStore((state) => state.pinnedRecipeIds);
  const removePinnedRecipe = useCatalogStore((state) => state.removePinnedRecipe);
  const [shareOpen, setShareOpen] = useState(false);
  const [shoppingOpen, setShoppingOpen] = useState(false);
  const recipesQuery = useQuery({
    queryKey: ["pinned-recipes", locale, pinnedRecipeIds],
    queryFn: () => listRecipesByIds(pinnedRecipeIds, locale),
    enabled: pinnedRecipeIds.length > 0,
    staleTime: 60_000,
  });
  const pinnedItems = useMemo(() => {
    const itemsById = new Map((recipesQuery.data ?? []).map((item) => [item.id, item]));
    return pinnedRecipeIds.flatMap((id) => {
      const item = itemsById.get(id);
      return item ? [item] : [];
    });
  }, [pinnedRecipeIds, recipesQuery.data]);

  if (pinnedRecipeIds.length === 0) {
    return (
      <div className={styles.page}>
        <header>
          <p>CookCook · Menu</p>
          <h1>{locale === "en" ? "Pinned menu" : "菜单"}</h1>
        </header>
        <section className={styles.empty}>
          <Pin aria-hidden="true" />
          <h2>{locale === "en" ? "No recipes pinned yet" : "还没有选中菜谱"}</h2>
          <p>
            {locale === "en"
              ? "Use the pin action on a recipe card to build your menu."
              : "在菜谱卡上点击图钉，把想做的菜加入菜单。"}
          </p>
          <Link to="/">{locale === "en" ? "Browse recipes" : "去选菜"}</Link>
        </section>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header>
        <p>CookCook · Menu</p>
        <h1>{locale === "en" ? "Tonight's menu" : "今日菜单"}</h1>
      </header>

      <section
        className={styles.menuPanel}
        aria-label={locale === "en" ? "Pinned menu" : "已选菜单"}
      >
        <div className={styles.names}>
          {pinnedItems.map((item, index) => (
            <span className={styles.nameChip} key={item.id}>
              <button
                className={styles.nameButton}
                type="button"
                aria-label={`定位到 ${item.card.title}`}
                onClick={() =>
                  document
                    .getElementById(`menu-card-${item.id}`)
                    ?.scrollIntoView({ behavior: "smooth", block: "center" })
                }
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                {item.card.title}
              </button>
              <button
                className={styles.removeName}
                type="button"
                aria-label={`从菜单移除 ${item.card.title}`}
                onClick={() => removePinnedRecipe(item.id)}
              >
                <X aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            disabled={recipesQuery.isLoading || pinnedItems.length === 0}
            onClick={() => {
              trackEvent("shopping_list_open", { count: pinnedItems.length, source: "menu_page" });
              setShoppingOpen(true);
            }}
          >
            <ShoppingBasket aria-hidden="true" />
            {locale === "en" ? "Buy ingredients" : "购买食材"}
          </button>
          <button
            type="button"
            disabled={recipesQuery.isLoading || pinnedItems.length === 0}
            onClick={() => {
              trackEvent("share_menu_open", { count: pinnedItems.length, source: "menu_page" });
              setShareOpen(true);
            }}
          >
            <Share2 aria-hidden="true" />
            {locale === "en" ? "Share" : "分享"}
          </button>
        </div>
      </section>

      {recipesQuery.isLoading ? (
        <p className={styles.loading} role="status">
          <LoaderCircle aria-hidden="true" />
          {locale === "en" ? "Loading selected recipes..." : "正在加载已选食谱..."}
        </p>
      ) : (
        <main className={styles.cardList}>
          {pinnedItems.map((item) => (
            <article className={styles.cardItem} id={`menu-card-${item.id}`} key={item.id}>
              <RecipeCard recipe={item.card} />
            </article>
          ))}
        </main>
      )}

      {shareOpen ? (
        <Suspense fallback={null}>
          <ShareModal items={pinnedItems} locale={locale} onClose={() => setShareOpen(false)} />
        </Suspense>
      ) : null}

      {shoppingOpen ? (
        <Suspense fallback={null}>
          <ShoppingListModal
            items={pinnedItems}
            locale={locale}
            onClose={() => setShoppingOpen(false)}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
