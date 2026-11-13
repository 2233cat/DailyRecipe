import { describe, expect, it } from "vitest";
import { cleanRecipeTitle } from "./recipe-title";

describe("cleanRecipeTitle", () => {
  it("removes creator and marketing prefixes", () => {
    expect(cleanRecipeTitle("超下饭肉末茄子")).toBe("肉末茄子");
    expect(cleanRecipeTitle("超简单省事咖喱饭")).toBe("咖喱饭");
    expect(cleanRecipeTitle("妈妈牌健康午餐肉 好吃到没朋友")).toBe("午餐肉");
  });

  it("keeps the dish after a colon and removes parenthetical notes", () => {
    expect(cleanRecipeTitle("迷迭香：干煸菜花")).toBe("干煸菜花");
    expect(cleanRecipeTitle("红烧肉（家常版）")).toBe("红烧肉");
    expect(cleanRecipeTitle("香气四溢！给孩子补充营养，怎能少了这碗西兰花土豆浓汤？")).toBe(
      "西兰花土豆浓汤",
    );
  });

  it("extracts dish-name candidates from story and promotion sentences", () => {
    expect(cleanRecipeTitle("比白暂鸡更嫩更鲜美的鸡肉做法———层层入味的秘汁烤鸡腿卷")).toBe(
      "秘汁烤鸡腿卷",
    );
    expect(cleanRecipeTitle("糖醋带鱼，从小吃到大依然没够儿")).toBe("糖醋带鱼");
    expect(cleanRecipeTitle("夏天来了，自家卤水鸭脚吃起来")).toBe("自家卤水鸭脚");
    expect(cleanRecipeTitle("勾人馋虫的美容大菜——【Q弹软糯魔法猪蹄】")).toBe("猪蹄");
    expect(cleanRecipeTitle("橄露Gallo经典特级初榨橄榄油试用之【培根干锅花菜】")).toBe(
      "培根干锅花菜",
    );
  });

  it("leaves a plain dish name unchanged", () => {
    expect(cleanRecipeTitle("香煎牛肝")).toBe("香煎牛肝");
  });
});
