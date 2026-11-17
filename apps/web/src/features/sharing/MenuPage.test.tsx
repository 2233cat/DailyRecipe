import { sampleRecipeCatalog } from "@cookcook/domain";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext, type AuthContextValue } from "../../auth/auth-context";
import { listRecipesByIds } from "../recipes/api/recipe-repository";
import { useCatalogStore } from "../recipes/model/catalog-store";
import { MenuPage } from "./MenuPage";

vi.mock("../recipes/api/recipe-repository", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../recipes/api/recipe-repository")>();
  return {
    ...actual,
    listRecipesByIds: vi.fn(),
  };
});

const recipe = sampleRecipeCatalog[0]!;
const authValue: AuthContextValue = {
  configured: false,
  loading: false,
  session: null,
  user: null,
  wechatLoginError: null,
  signIn: vi.fn(async () => undefined),
  signUp: vi.fn(async () => ({ needsEmailConfirmation: false })),
  signInWithWechat: vi.fn(async () => undefined),
  signOut: vi.fn(async () => undefined),
  clearWechatLoginError: vi.fn(),
};

function renderMenuPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <AuthContext.Provider value={authValue}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <MenuPage />
        </MemoryRouter>
      </QueryClientProvider>
    </AuthContext.Provider>,
  );
}

describe("MenuPage", () => {
  beforeEach(() => {
    useCatalogStore.setState({ pinnedRecipeIds: [recipe.id] });
    vi.mocked(listRecipesByIds).mockResolvedValue([recipe]);
  });

  it("shows pinned names and selected recipe cards in the menu body", async () => {
    renderMenuPage();

    const panel = await screen.findByRole("region", { name: "已选菜单" });
    expect(
      await within(panel).findByRole("button", { name: `定位到 ${recipe.card.title}` }),
    ).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "购买食材" })).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "分享" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByText(recipe.card.title).length).toBeGreaterThan(1));
  });

  it("removes a recipe from the pinned menu with its name-row close button", async () => {
    renderMenuPage();

    const panel = await screen.findByRole("region", { name: "已选菜单" });
    fireEvent.click(
      await within(panel).findByRole("button", { name: `从菜单移除 ${recipe.card.title}` }),
    );

    expect(useCatalogStore.getState().pinnedRecipeIds).toEqual([]);
    expect(await screen.findByText("还没有选中菜谱")).toBeInTheDocument();
  });

  it("opens the shopping list and share sheets from the menu actions", async () => {
    renderMenuPage();

    const panel = await screen.findByRole("region", { name: "已选菜单" });
    await within(panel).findByRole("button", { name: `定位到 ${recipe.card.title}` });
    fireEvent.click(within(panel).getByRole("button", { name: "购买食材" }));
    expect(
      await screen.findByRole("dialog", { name: "采购清单" }, { timeout: 6000 }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "关闭" }));

    fireEvent.click(within(panel).getByRole("button", { name: "分享" }));
    expect(
      await screen.findByRole("dialog", { name: "今晚菜单" }, { timeout: 6000 }),
    ).toBeInTheDocument();
  }, 15_000);
});
