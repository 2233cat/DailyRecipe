import { useQuery } from "@tanstack/react-query";
import { Pin } from "lucide-react";
import { Link } from "react-router-dom";
import { listRecipesByIds } from "../recipes/api/recipe-repository";
import { useCatalogStore } from "../recipes/model/catalog-store";
import { PinnedTray } from "./PinnedTray";
import styles from "./MenuPage.module.css";

export function MenuPage() {
  const locale = useCatalogStore((state) => state.locale);
  const pinnedRecipeIds = useCatalogStore((state) => state.pinnedRecipeIds);
  const recipesQuery = useQuery({
    queryKey: ["pinned-recipes", locale, pinnedRecipeIds],
    queryFn: () => listRecipesByIds(pinnedRecipeIds, locale),
    enabled: pinnedRecipeIds.length > 0,
    staleTime: 60_000,
  });
  const pinnedItems = recipesQuery.data ?? [];

  return (
    <div className={styles.page}>
      <header>
        <p>CookCook · Menu</p>
        <h1>{locale === "en" ? "Pinned menu" : "菜单"}</h1>
      </header>

      {pinnedItems.length > 0 ? (
        <PinnedTray items={pinnedItems} />
      ) : (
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
      )}
    </div>
  );
}
