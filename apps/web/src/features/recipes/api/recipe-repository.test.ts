import { describe, expect, it } from "vitest";
import { localizeSampleCatalog } from "./recipe-repository";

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
});
