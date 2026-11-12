import type { Locale } from "@cookcook/domain";
import { create } from "zustand";

export type RecommendationMode = "random" | "pantry";
export type DifficultyFilter = "all" | "easy" | "medium" | "hard";

interface CatalogState {
  query: string;
  activeTag: string;
  cuisine: string;
  dishType: string;
  difficulty: DifficultyFilter;
  maxTime: number | null;
  locale: Locale;
  recommendationMode: RecommendationMode | null;
  recommendationNonce: number;
  recommendedRecipeId: string | null;
  pinnedRecipeIds: string[];
  setQuery: (query: string) => void;
  setActiveTag: (tag: string) => void;
  setCuisine: (cuisine: string) => void;
  setDishType: (dishType: string) => void;
  setDifficulty: (difficulty: DifficultyFilter) => void;
  setMaxTime: (maxTime: number | null) => void;
  setLocale: (locale: Locale) => void;
  requestRecommendation: (mode: RecommendationMode) => void;
  setRecommendedRecipe: (recipeId: string, nonce: number) => void;
  togglePinnedRecipe: (recipeId: string) => void;
  removePinnedRecipe: (recipeId: string) => void;
}

export const useCatalogStore = create<CatalogState>((set) => ({
  query: "",
  activeTag: "全部",
  cuisine: "all",
  dishType: "all",
  difficulty: "all",
  maxTime: null,
  locale: "zh-CN",
  recommendationMode: "pantry",
  recommendationNonce: 0,
  recommendedRecipeId: null,
  pinnedRecipeIds: [],
  setQuery: (query) => set({ query }),
  setActiveTag: (activeTag) => set({ activeTag }),
  setCuisine: (cuisine) => set({ cuisine }),
  setDishType: (dishType) => set({ dishType }),
  setDifficulty: (difficulty) => set({ difficulty }),
  setMaxTime: (maxTime) => set({ maxTime }),
  setLocale: (locale) => set({ locale }),
  requestRecommendation: (recommendationMode) =>
    set((state) => ({
      recommendationMode,
      recommendationNonce: state.recommendationNonce + 1,
      recommendedRecipeId: null,
    })),
  togglePinnedRecipe: (recipeId) =>
    set((state) => {
      if (state.pinnedRecipeIds.includes(recipeId)) {
        return { pinnedRecipeIds: state.pinnedRecipeIds.filter((id) => id !== recipeId) };
      }
      if (state.pinnedRecipeIds.length >= 5) return state;
      return { pinnedRecipeIds: [...state.pinnedRecipeIds, recipeId] };
    }),
  removePinnedRecipe: (recipeId) =>
    set((state) => ({
      pinnedRecipeIds: state.pinnedRecipeIds.filter((id) => id !== recipeId),
    })),
  setRecommendedRecipe: (recommendedRecipeId, recommendationNonce) =>
    set((state) =>
      state.recommendationNonce === recommendationNonce ? { recommendedRecipeId } : {},
    ),
}));
