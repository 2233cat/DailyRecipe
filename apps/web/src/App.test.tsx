import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { App } from "./App";
import { AuthProvider } from "./auth/AuthProvider";
import { useCatalogStore } from "./features/recipes/model/catalog-store";

function renderApp(initialEntries: string[] = ["/"]) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("App", () => {
  beforeEach(() => {
    useCatalogStore.setState({
      query: "",
      activeTag: "全部",
      cuisine: "all",
      dishType: "all",
      difficulty: "all",
      maxTime: null,
      locale: "zh-CN",
      recommendationMode: null,
      recommendationNonce: 0,
      recommendedRecipeId: null,
      pinnedRecipeIds: [],
    });
  });

  it("browses the recipe deck and opens a recipe detail", async () => {
    renderApp();

    expect(await screen.findByRole("heading", { name: "今天做什么" })).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "查看 香煎牛肝" }));

    expect(await screen.findByText("返回主页")).toBeInTheDocument();
    expect(
      await screen.findByText("牛肝外层焦香、内部柔嫩，用无花果和黑莓平衡油脂与酸度。"),
    ).toBeInTheDocument();
  });

  it("filters recipes by ingredient and name", async () => {
    renderApp();

    const search = await screen.findByRole("searchbox", { name: "搜索食谱" });
    fireEvent.change(search, { target: { value: "三文鱼" } });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "查看 味噌烤三文鱼" })).toBeInTheDocument();
    });
    expect(screen.queryByRole("button", { name: "查看 香煎牛肝" })).not.toBeInTheDocument();
  });

  it("filters recipes by structured metadata", async () => {
    renderApp();

    const difficulty = await screen.findByRole("combobox", { name: "难度" });
    fireEvent.change(difficulty, { target: { value: "medium" } });

    expect(await screen.findByRole("button", { name: "查看 香煎牛肝" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "查看 香草柠檬鸡胸" })).not.toBeInTheDocument();
  });

  it("switches between Chinese and English recipe content", async () => {
    renderApp();

    expect(await screen.findByRole("button", { name: "查看 香煎牛肝" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "切换到英文" }));
    expect(
      await screen.findByRole("button", { name: "查看 Pan-Seared Liver with Figs & Blackberries" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "What to cook today" })).toBeInTheDocument();
  });

  it("draws a random recipe from the recommendation menu", async () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(0);
    renderApp();

    fireEvent.click(await screen.findByRole("button", { name: "推荐" }));
    expect(screen.getByRole("menuitem", { name: "根据冰箱存储食材推荐" })).toBeDisabled();
    fireEvent.click(screen.getByRole("menuitem", { name: "随机推荐" }));

    await waitFor(() => {
      expect(useCatalogStore.getState().recommendedRecipeId).toBe("pan-seared-liver");
    });
    expect(await screen.findByRole("button", { name: "查看 香煎牛肝" })).toBeInTheDocument();
    random.mockRestore();
  });

  it("keeps the local card experience available when Supabase is not configured", async () => {
    renderApp();

    expect(await screen.findByText("Private Kitchen")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "查看 香煎牛肝" })).toBeInTheDocument();
  });

  it("provides five mobile navigation destinations", async () => {
    const { container } = renderApp();

    const navigation = container.querySelector<HTMLElement>('nav[aria-label="移动导航"]');
    expect(navigation).not.toBeNull();
    expect(navigation!.querySelectorAll("a")).toHaveLength(5);

    fireEvent.click(within(navigation!).getByRole("link", { name: "菜谱", hidden: true }));
    expect(await screen.findByRole("heading", { name: "菜谱" })).toBeInTheDocument();
  });
});
