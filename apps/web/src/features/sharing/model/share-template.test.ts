import { describe, expect, it } from "vitest";
import { selectShareTemplate } from "./share-template";

describe("selectShareTemplate", () => {
  it("selects the single card template for one item", () => {
    expect(selectShareTemplate(1)).toBe("single");
  });

  it("selects the list template for two or three items", () => {
    expect(selectShareTemplate(2)).toBe("list");
    expect(selectShareTemplate(3)).toBe("list");
  });

  it("selects the cover grid template for four or five items", () => {
    expect(selectShareTemplate(4)).toBe("cover-grid");
    expect(selectShareTemplate(5)).toBe("cover-grid");
  });
});
