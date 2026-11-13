import { RecipeDeck } from "@cookcook/recipe-card";
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../auth/auth-context";
import { getCurrentUserProfile } from "../../../auth/profile-repository";
import { trackEvent } from "../../../lib/monitoring";
import { useDebouncedValue } from "../../../lib/use-debounced-value";
import { listPantryIngredients } from "../../pantry/api/pantry-repository";
import { PinnedTray } from "../../sharing/PinnedTray";
import { RecommendationMenu } from "../../recommendations/RecommendationMenu";
import { recommendFromPantry, recommendRandom } from "../../recommendations/model/recommendation";
import {
  listFavoriteRecipeIds,
  listRecipesByIds,
  queryRecipeCatalog,
  setRecipeFavorite,
  type RecipeCatalogPage,
} from "../api/recipe-repository";
import { useCatalogStore, type DifficultyFilter } from "../model/catalog-store";
import styles from "./HomePage.module.css";

const CUISINE_OPTIONS = ["中餐", "西餐", "泰式", "日式", "韩式"] as const;
const DISH_TYPE_OPTIONS = ["主菜", "汤", "粥", "面食", "甜品", "饮品"] as const;

const cuisineLabels: Record<(typeof CUISINE_OPTIONS)[number], string> = {
  中餐: "Chinese",
  西餐: "Western",
  泰式: "Thai",
  日式: "Japanese",
  韩式: "Korean",
};

const dishTypeLabels: Record<(typeof DISH_TYPE_OPTIONS)[number], string> = {
  主菜: "Main",
  汤: "Soup",
  粥: "Porridge",
  面食: "Pasta",
  甜品: "Dessert",
  饮品: "Drink",
};

export function HomePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { configured, user } = useAuth();
  const query = useCatalogStore((state) => state.query);
  const cuisine = useCatalogStore((state) => state.cuisine);
  const dishType = useCatalogStore((state) => state.dishType);
  const difficulty = useCatalogStore((state) => state.difficulty);
  const maxTime = useCatalogStore((state) => state.maxTime);
  const locale = useCatalogStore((state) => state.locale);
  const recommendationMode = useCatalogStore((state) => state.recommendationMode);
  const recommendationNonce = useCatalogStore((state) => state.recommendationNonce);
  const recommendedRecipeId = useCatalogStore((state) => state.recommendedRecipeId);
  const pinnedRecipeIds = useCatalogStore((state) => state.pinnedRecipeIds);
  const setQuery = useCatalogStore((state) => state.setQuery);
  const setCuisine = useCatalogStore((state) => state.setCuisine);
  const setDishType = useCatalogStore((state) => state.setDishType);
  const setDifficulty = useCatalogStore((state) => state.setDifficulty);
  const setMaxTime = useCatalogStore((state) => state.setMaxTime);
  const setRecommendedRecipe = useCatalogStore((state) => state.setRecommendedRecipe);
  const togglePinnedRecipe = useCatalogStore((state) => state.togglePinnedRecipe);
  const [recommendationNotice, setRecommendationNotice] = useState<string | null>(null);
  const [activeRecipeId, setActiveRecipeId] = useState<string | null>(null);
  const handledRecommendationNonce = useRef(0);
  const debouncedQuery = useDebouncedValue(query.trim(), 250);
  const recipeQueryKey = useMemo(
    () =>
      ["recipe-catalog", locale, debouncedQuery, cuisine, dishType, difficulty, maxTime] as const,
    [cuisine, debouncedQuery, difficulty, dishType, locale, maxTime],
  );
  const favoriteQueryKey = useMemo(
    () => ["recipe-favorites", user?.id ?? "guest"] as const,
    [user?.id],
  );
  const pantryQueryKey = useMemo(
    () => ["pantry-ingredients", user?.id ?? "guest"] as const,
    [user?.id],
  );
  const profileQueryKey = useMemo(() => ["user-profile", user?.id ?? "guest"] as const, [user?.id]);
  const recipesQuery = useInfiniteQuery({
    queryKey: recipeQueryKey,
    queryFn: ({ pageParam }) =>
      queryRecipeCatalog(
        {
          search: debouncedQuery,
          cuisine: cuisine === "all" ? "" : cuisine,
          dishType: dishType === "all" ? "" : dishType,
          difficulty: difficulty === "all" ? undefined : difficulty,
          maxTime,
          cursor: pageParam,
          limit: 20,
        },
        locale,
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextCursor : undefined),
    staleTime: 60_000,
  });
  const {
    fetchNextPage: fetchNextCatalogPage,
    hasNextPage: hasNextCatalogPage,
    isFetchingNextPage: isFetchingNextCatalogPage,
  } = recipesQuery;
  const favoritesQuery = useQuery({
    queryKey: favoriteQueryKey,
    queryFn: listFavoriteRecipeIds,
    enabled: configured && Boolean(user),
  });
  const pantryQuery = useQuery({
    queryKey: pantryQueryKey,
    queryFn: listPantryIngredients,
    enabled: configured && Boolean(user) && recommendationMode === "pantry",
  });
  const profileQuery = useQuery({
    queryKey: profileQueryKey,
    queryFn: getCurrentUserProfile,
    enabled: configured && Boolean(user),
  });
  const pinnedQuery = useQuery({
    queryKey: ["pinned-recipes", locale, pinnedRecipeIds],
    queryFn: () => listRecipesByIds(pinnedRecipeIds, locale),
    enabled: pinnedRecipeIds.length > 0,
    staleTime: 60_000,
  });
  const displayName =
    profileQuery.data?.displayName ??
    (typeof user?.user_metadata?.display_name === "string"
      ? user.user_metadata.display_name
      : null);
  const recommendationPreferences = useMemo(
    () =>
      profileQuery.data
        ? {
            tastePreferences: profileQuery.data.tastePreferences,
            dietaryRestrictions: profileQuery.data.dietaryRestrictions,
            fatLossMode: profileQuery.data.fatLossMode,
          }
        : undefined,
    [profileQuery.data],
  );

  const copy =
    locale === "zh-CN"
      ? {
          eyebrow: "Private recipe collection",
          greeting: displayName ? `欢迎，${displayName}` : "欢迎回来",
          title: "今天做什么",
          searchLabel: "搜索食谱",
          search: "搜索菜名、标签或食材",
          loading: "正在整理食谱卡...",
          pantryFallback: "冰箱里暂无可匹配食材，已随机抽出一张卡",
          recommend: "推荐",
          cuisine: "菜系",
          dishType: "种类",
          difficulty: "难度",
          time: "时长",
          all: "全部",
        }
      : {
          eyebrow: "Private recipe collection",
          greeting: displayName ? `Welcome, ${displayName}` : "Welcome back",
          title: "What to cook today",
          searchLabel: "Search recipes",
          search: "Search recipes, tags, or ingredients",
          loading: "Shuffling recipe cards...",
          pantryFallback: "No pantry ingredients matched, so a random card was drawn",
          recommend: "Recommend",
          cuisine: "Cuisine",
          dishType: "Type",
          difficulty: "Difficulty",
          time: "Time",
          all: "All",
        };

  const items = useMemo(
    () => recipesQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [recipesQuery.data?.pages],
  );
  const pinnedItems = useMemo(() => pinnedQuery.data ?? [], [pinnedQuery.data]);

  useEffect(() => {
    if (
      !recommendationMode ||
      recommendedRecipeId ||
      handledRecommendationNonce.current === recommendationNonce ||
      items.length === 0
    ) {
      return;
    }
    if (recommendationMode === "pantry" && user && pantryQuery.isLoading) return;

    const today = new Date().toISOString().slice(0, 10);
    const pantryIngredients = pantryQuery.data ?? [];
    const result =
      recommendationMode === "pantry"
        ? recommendFromPantry(
            items,
            pantryIngredients,
            today,
            Math.random,
            recommendationPreferences,
          )
        : recommendRandom(items, Math.random, recommendationPreferences);

    if (!result) return;

    handledRecommendationNonce.current = recommendationNonce;
    setRecommendedRecipe(result.item.id, recommendationNonce);
    setActiveRecipeId(result.item.id);
    trackEvent("recipe_recommended", {
      mode: recommendationMode,
      matchedIngredients: result.matchedIngredientIds.length,
    });
    setRecommendationNotice(
      recommendationMode === "pantry" && pantryIngredients.length === 0
        ? copy.pantryFallback
        : result.reason === "pantry_matches"
          ? locale === "zh-CN"
            ? `已根据冰箱中的 ${result.matchedIngredientIds.length} 种食材抽出“${result.item.card.title}”`
            : `Drew “${result.item.card.title}” using ${result.matchedIngredientIds.length} pantry ingredients`
          : locale === "zh-CN"
            ? `已随机抽出“${result.item.card.title}”`
            : `Drew “${result.item.card.title}” at random`,
    );
  }, [
    copy.pantryFallback,
    items,
    locale,
    pantryQuery.data,
    pantryQuery.isLoading,
    recommendationMode,
    recommendationNonce,
    recommendationPreferences,
    recommendedRecipeId,
    setRecommendedRecipe,
    user,
  ]);

  const prefetchNextCatalogPage = useCallback(async () => {
    if (!hasNextCatalogPage || isFetchingNextCatalogPage) return;

    await fetchNextCatalogPage();
    const data =
      queryClient.getQueryData<InfiniteData<RecipeCatalogPage, string | null>>(recipeQueryKey);
    if (!data || data.pages.length <= 3) return;

    queryClient.setQueryData<InfiniteData<RecipeCatalogPage, string | null>>(recipeQueryKey, {
      ...data,
      pages: data.pages.slice(-3),
      pageParams: data.pageParams.slice(-3),
    });
  }, [
    fetchNextCatalogPage,
    hasNextCatalogPage,
    isFetchingNextCatalogPage,
    queryClient,
    recipeQueryKey,
  ]);

  const handleFavoriteChange = useCallback(
    (recipeId: string, favorite: boolean) => {
      if (!user) return;

      queryClient.setQueryData<string[]>(favoriteQueryKey, (current = []) => {
        const next = new Set(current);
        if (favorite) next.add(recipeId);
        else next.delete(recipeId);
        return [...next];
      });

      void setRecipeFavorite(recipeId, favorite).catch(() => {
        void queryClient.invalidateQueries({ queryKey: favoriteQueryKey });
      });
    },
    [favoriteQueryKey, queryClient, user],
  );

  const handleActiveItemChange = useCallback((item: (typeof items)[number]) => {
    setActiveRecipeId(item.id);
  }, []);

  const handleNearEnd = useCallback(() => {
    void prefetchNextCatalogPage();
  }, [prefetchNextCatalogPage]);

  useEffect(() => {
    setActiveRecipeId(null);
  }, [cuisine, debouncedQuery, difficulty, dishType, maxTime]);

  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <div>
          <p className={styles.eyebrow}>{copy.eyebrow}</p>
          <p className={styles.mobileGreeting}>{copy.greeting}</p>
          <h1 className={styles.title}>{copy.title}</h1>
        </div>
        <div className={styles.searchColumn}>
          <label className={styles.search}>
            <Search aria-hidden="true" />
            <span className={styles.srOnly}>{copy.searchLabel}</span>
            <input
              type="search"
              placeholder={copy.search}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
      </header>

      <div className={styles.structuredFilters}>
        <div className={`${styles.filterControl} ${styles.recommendationControl}`}>
          <span className={styles.filterLabel}>{copy.recommend}</span>
          <RecommendationMenu className={styles.recommendationMenu} />
        </div>
        <label>
          <span className={styles.filterLabel}>{copy.cuisine}</span>
          <select value={cuisine} onChange={(event) => setCuisine(event.target.value)}>
            <option value="all">{copy.all}</option>
            {CUISINE_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {locale === "en" ? cuisineLabels[value] : value}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={styles.filterLabel}>{copy.dishType}</span>
          <select value={dishType} onChange={(event) => setDishType(event.target.value)}>
            <option value="all">{copy.all}</option>
            {DISH_TYPE_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {locale === "en" ? dishTypeLabels[value] : value}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={styles.filterLabel}>{copy.time}</span>
          <select
            value={maxTime ?? "all"}
            onChange={(event) =>
              setMaxTime(event.target.value === "all" ? null : Number(event.target.value))
            }
          >
            <option value="all">{copy.all}</option>
            <option value="20">20 MIN</option>
            <option value="30">30 MIN</option>
            <option value="40">40 MIN</option>
          </select>
        </label>
        <label>
          <span className={styles.filterLabel}>{copy.difficulty}</span>
          <select
            value={difficulty}
            onChange={(event) => setDifficulty(event.target.value as DifficultyFilter)}
          >
            <option value="all">{copy.all}</option>
            <option value="easy">{locale === "en" ? "Easy" : "简单"}</option>
            <option value="medium">{locale === "en" ? "Medium" : "中等"}</option>
            <option value="hard">{locale === "en" ? "Hard" : "困难"}</option>
          </select>
        </label>
      </div>

      <PinnedTray items={pinnedItems} />

      {recommendationNotice ? (
        <p className={styles.recommendationNotice} role="status">
          {recommendationNotice}
        </p>
      ) : null}

      <div
        className={styles.deckSlot}
        aria-busy={recipesQuery.isLoading || recipesQuery.isFetchingNextPage}
      >
        {recipesQuery.isLoading ? (
          <p className={styles.loading} role="status">
            {copy.loading}
          </p>
        ) : (
          <RecipeDeck
            key={recipeQueryKey.join("|")}
            items={items}
            activeItemId={activeRecipeId ?? undefined}
            drawRecipeId={recommendedRecipeId ?? undefined}
            drawNonce={recommendationNonce || undefined}
            pinnedIds={pinnedRecipeIds}
            onActiveItemChange={handleActiveItemChange}
            onNearEnd={handleNearEnd}
            onPinnedChange={({ id }) => togglePinnedRecipe(id)}
            favoriteIds={user ? (favoritesQuery.data ?? []) : undefined}
            onFavoriteChange={({ id }, favorite) => handleFavoriteChange(id, favorite)}
            onOpen={(item) => navigate(`/recipes/${item.id}`)}
          />
        )}
      </div>
    </div>
  );
}
