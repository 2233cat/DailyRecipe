import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Heart, LoaderCircle, Plus, Search, Utensils } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../auth/auth-context";
import { trackEvent } from "../../../lib/monitoring";
import { useDebouncedValue } from "../../../lib/use-debounced-value";
import {
  listFavoriteRecipeIds,
  queryRecipeCatalog,
  type ImportedRecipeResult,
} from "../api/recipe-repository";
import { RecipeImportSheet } from "../components/RecipeImportSheet";
import { useCatalogStore } from "../model/catalog-store";
import styles from "./RecipesPage.module.css";

const PAGE_SIZE = 24;
const ROW_HEIGHT = 108;
const OVERSCAN_ROWS = 5;

function useVisibleRowRange(count: number) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState({ start: 0, end: Math.min(count, 12) });

  useEffect(() => {
    const updateRange = () => {
      const container = containerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const visibleTop = Math.max(0, -rect.top);
      const visibleHeight = Math.max(0, window.innerHeight - Math.max(0, rect.top));
      const start = Math.min(
        count,
        Math.max(0, Math.floor(visibleTop / ROW_HEIGHT) - OVERSCAN_ROWS),
      );
      const end = Math.min(
        count,
        Math.ceil((visibleTop + visibleHeight) / ROW_HEIGHT) + OVERSCAN_ROWS,
      );
      setRange((current) =>
        current.start === start && current.end === end ? current : { start, end },
      );
    };

    updateRange();
    window.addEventListener("scroll", updateRange, { passive: true });
    window.addEventListener("resize", updateRange);
    return () => {
      window.removeEventListener("scroll", updateRange);
      window.removeEventListener("resize", updateRange);
    };
  }, [count]);

  return { containerRef, range };
}

export function RecipesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { configured, user } = useAuth();
  const locale = useCatalogStore((state) => state.locale);
  const [query, setQuery] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const debouncedQuery = useDebouncedValue(query.trim(), 250);
  const favoriteQueryKey = useMemo(
    () => ["recipe-favorites", user?.id ?? "guest"] as const,
    [user?.id],
  );
  const favoritesQuery = useQuery({
    queryKey: favoriteQueryKey,
    queryFn: listFavoriteRecipeIds,
    enabled: configured && Boolean(user),
  });
  const favoriteIds = useMemo(() => new Set(favoritesQuery.data ?? []), [favoritesQuery.data]);
  const recipesQuery = useInfiniteQuery({
    queryKey: ["recipe-catalog-list", locale, debouncedQuery],
    queryFn: ({ pageParam }) =>
      queryRecipeCatalog(
        {
          search: debouncedQuery,
          cursor: pageParam,
          limit: PAGE_SIZE,
        },
        locale,
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextCursor : undefined),
    staleTime: 60_000,
  });
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = recipesQuery;
  const items = useMemo(
    () => recipesQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [recipesQuery.data?.pages],
  );
  const { containerRef, range } = useVisibleRowRange(items.length);
  const visibleItems = items.slice(range.start, range.end);

  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage) return;

    const loadNearBottom = () => {
      const remaining =
        document.documentElement.scrollHeight - (window.innerHeight + window.scrollY);
      if (remaining < 480) void fetchNextPage();
    };

    window.addEventListener("scroll", loadNearBottom, { passive: true });
    loadNearBottom();
    return () => window.removeEventListener("scroll", loadNearBottom);
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const handleImported = useCallback(
    ({ recipeId }: ImportedRecipeResult) => {
      setImportOpen(false);
      trackEvent("xiaohongshu_recipe_imported", { recipeId });
      void queryClient.invalidateQueries({ queryKey: ["recipe-catalog-list"] });
      void queryClient.invalidateQueries({ queryKey: ["recipe-catalog"] });
      navigate(`/recipes/${recipeId}`);
    },
    [navigate, queryClient],
  );

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p>CookCook · Recipes</p>
          <h1>{locale === "en" ? "All recipes" : "菜谱"}</h1>
        </div>
        <button
          className={styles.addButton}
          type="button"
          aria-haspopup="dialog"
          aria-label="添加小红书食谱"
          onClick={() => setImportOpen(true)}
        >
          <Plus aria-hidden="true" />
          <span>添加</span>
        </button>
      </header>

      <label className={styles.search}>
        <Search aria-hidden="true" />
        <span className={styles.srOnly}>{locale === "en" ? "Search recipes" : "搜索菜谱"}</span>
        <input
          type="search"
          value={query}
          placeholder={
            locale === "en" ? "Search names, tags, or ingredients" : "搜索菜名、标签或食材"
          }
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>

      <section
        className={styles.listViewport}
        aria-busy={recipesQuery.isLoading || recipesQuery.isFetchingNextPage}
      >
        {recipesQuery.isLoading ? (
          <p className={styles.state} role="status">
            正在加载菜谱...
          </p>
        ) : items.length === 0 ? (
          <p className={styles.state}>没有找到符合条件的菜谱。</p>
        ) : (
          <div
            className={styles.virtualList}
            ref={containerRef}
            style={{ height: items.length * ROW_HEIGHT }}
            role="list"
            aria-label="菜谱列表"
          >
            {visibleItems.map((item, offset) => {
              const index = range.start + offset;
              const isFavorite = favoriteIds.has(item.id);
              return (
                <div
                  className={styles.virtualItem}
                  key={item.id}
                  role="listitem"
                  data-virtual-index={index}
                  style={{ transform: `translateY(${index * ROW_HEIGHT}px)` }}
                >
                  <button
                    className={styles.card}
                    type="button"
                    onClick={() => navigate(`/recipes/${item.id}`)}
                  >
                    <span className={styles.thumbnail}>
                      <Utensils aria-hidden="true" />
                      {item.card.imageUrl ? (
                        <img
                          src={item.card.imageUrl}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={(event) => {
                            event.currentTarget.hidden = true;
                            event.currentTarget.style.display = "none";
                          }}
                        />
                      ) : null}
                    </span>
                    <span className={styles.content}>
                      <strong>{item.card.title}</strong>
                      <small>{item.card.subtitle}</small>
                      <span className={styles.meta}>
                        {item.card.tags.slice(0, 2).join(" · ")} · {item.card.time}
                      </span>
                    </span>
                    <span className={styles.cardActions}>
                      {isFavorite ? (
                        <span className={styles.favoriteMark} role="img" aria-label="已收藏">
                          <Heart aria-hidden="true" />
                        </span>
                      ) : null}
                      <ArrowUpRight aria-hidden="true" />
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {recipesQuery.isFetchingNextPage ? (
          <p className={styles.loadingMore} role="status">
            <LoaderCircle aria-hidden="true" />
            正在加载更多...
          </p>
        ) : null}
      </section>

      <RecipeImportSheet
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={handleImported}
      />
    </div>
  );
}
