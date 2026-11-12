import { describe, expect, it, vi } from "vitest";
import { listRecipesByIds, localizeSampleCatalog, queryRecipeCatalog } from "./recipe-repository";

vi.mock("../../../lib/supabase", () => ({
  getSupabaseClient: vi.fn(),
  isSupabaseConfigured: () => false,
}));

describe("localizeSampleCatalog", () => {
  it("swaps the primary and secondary title for English mode", () => {
    const items = localizeSampleCatalog("en");
    expect(items).toHaveLength(5);
    expect(items[0]?.card.title).toBe("Pan-Seared Liver with Figs & Blackberries");
    expect(items[0]?.card.englishTitle).toBe("香煎牛肝");
  });

  it("keeps Chinese as the primary title by default", () => {
    expect(localizeSampleCatalog("zh-CN")[0]?.card.title).toBe("香煎牛肝");
  });

  it("paginates the local fallback with a stable cursor", async () => {
    const firstPage = await queryRecipeCatalog({ limit: 2 }, "zh-CN");
    const secondPage = await queryRecipeCatalog(
      { limit: 2, cursor: firstPage.nextCursor },
      "zh-CN",
    );

    expect(firstPage.items).toHaveLength(2);
    expect(firstPage.hasMore).toBe(true);
    expect(secondPage.items[0]?.id).not.toBe(firstPage.items[0]?.id);
    expect(secondPage.items[0]?.id).not.toBe(firstPage.items[1]?.id);
  });

  it("searches ingredient names in the local fallback", async () => {
    const page = await queryRecipeCatalog({ search: "三文鱼", limit: 20 }, "zh-CN");

    expect(page.items).toHaveLength(1);
    expect(page.items[0]?.card.title).toBe("味噌烤三文鱼");
  });

  it("loads recipes by ids for the pinned menu", async () => {
    const ids = localizeSampleCatalog("zh-CN")
      .slice(0, 2)
      .map((item) => item.id);

    expect(await listRecipesByIds(ids, "zh-CN")).toHaveLength(2);
  });
});
