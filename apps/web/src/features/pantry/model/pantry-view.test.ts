import { describe, expect, it } from "vitest";
import {
  daysUntilExpiry,
  formatPantryQuantity,
  remainingAfterUsage,
  resolvePantrySection,
} from "./pantry-view";

describe("pantry view helpers", () => {
  it("maps ingredient categories into pantry sections", () => {
    expect(resolvePantrySection("肉类", "牛肉")).toBe("meat");
    expect(resolvePantrySection("蔬菜", "菠菜")).toBe("produce");
    expect(resolvePantrySection("饮品", "鲜牛奶")).toBe("drinks");
    expect(resolvePantrySection("谷物", "燕麦")).toBe("grains");
    expect(resolvePantrySection("熟食", "卤牛肉")).toBe("prepared");
    expect(resolvePantrySection("调料", "生抽")).toBe("condiments");
  });

  it("calculates and formats remaining quantities", () => {
    expect(remainingAfterUsage(1, 1 / 2)).toBe(0.5);
    expect(remainingAfterUsage(1, 1)).toBe(0);
    expect(formatPantryQuantity(0.5)).toBe("1/2");
    expect(formatPantryQuantity(0.75)).toBe("3/4");
    expect(formatPantryQuantity(250)).toBe("250");
    expect(formatPantryQuantity(333.333)).toBe("333.3");
  });

  it("calculates days remaining from the user's local date", () => {
    expect(daysUntilExpiry("2026-11-20", "2026-11-17")).toBe(3);
    expect(daysUntilExpiry("2026-11-16", "2026-11-17")).toBe(-1);
  });
});
