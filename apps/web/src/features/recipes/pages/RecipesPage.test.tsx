import { sampleRecipeCatalog } from "@cookcook/domain";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { User } from "@supabase/supabase-js";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext, type AuthContextValue } from "../../../auth/auth-context";
import {
  importRecipeFromXiaohongshu,
  listFavoriteRecipeIds,
  queryRecipeCatalog,
} from "../api/recipe-repository";
import { RecipesPage } from "./RecipesPage";

vi.mock("../api/recipe-repository", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api/recipe-repository")>();
  return {
    ...actual,
    importRecipeFromXiaohongshu: vi.fn(),
    listFavoriteRecipeIds: vi.fn(),
    queryRecipeCatalog: vi.fn(),
  };
});

const recipe = sampleRecipeCatalog[0]!;
const user = { id: "10000000-0000-4000-8000-000000000001" } as User;
const authValue: AuthContextValue = {
  configured: true,
  loading: false,
  session: null,
  user,
  wechatLoginError: null,
  signIn: vi.fn(async () => undefined),
  signUp: vi.fn(async () => ({ needsEmailConfirmation: false })),
  signInWithWechat: vi.fn(async () => undefined),
  signOut: vi.fn(async () => undefined),
  clearWechatLoginError: vi.fn(),
};

function renderRecipesPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <AuthContext.Provider value={authValue}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RecipesPage />
        </MemoryRouter>
      </QueryClientProvider>
    </AuthContext.Provider>,
  );
}

describe("RecipesPage", () => {
  beforeEach(() => {
    vi.mocked(queryRecipeCatalog).mockResolvedValue({
      items: [recipe],
      nextCursor: null,
      hasMore: false,
    });
    vi.mocked(listFavoriteRecipeIds).mockResolvedValue([recipe.id]);
    vi.mocked(importRecipeFromXiaohongshu).mockResolvedValue({
      recipeId: "20000000-0000-4000-8000-000000000002",
      title: "新食谱",
    });
  });

  it("shows the favorite mark for recipes favorited on the home page", async () => {
    renderRecipesPage();

    await screen.findByText(recipe.card.title);
    expect(screen.getByRole("img", { name: "已收藏" })).toBeInTheDocument();
  });

  it("opens the Xiaohongshu import sheet and submits a valid link", async () => {
    renderRecipesPage();

    await screen.findByText(recipe.card.title);
    fireEvent.click(screen.getByRole("button", { name: "添加小红书食谱" }));
    expect(screen.getByRole("dialog", { name: "添加小红书食谱" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("笔记链接"), {
      target: { value: "https://www.xiaohongshu.com/explore/example" },
    });
    fireEvent.click(screen.getByRole("button", { name: "识别并添加" }));

    await waitFor(() => {
      expect(vi.mocked(importRecipeFromXiaohongshu).mock.calls[0]?.[0]).toBe(
        "https://www.xiaohongshu.com/explore/example",
      );
    });
  });
});
