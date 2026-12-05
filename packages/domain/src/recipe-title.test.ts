import { describe, expect, it } from "vitest";
import { cleanRecipeTitle, reviewRecipeTitle } from "./recipe-title";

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

  it("removes trial branding, alternative names and topic-style story tails", () => {
    expect(cleanRecipeTitle("据说藕带这样做不仅健康吃了还能变瘦")).toBe("藕带");
    expect(cleanRecipeTitle("酒酿酱香无油煎鸡翅VS酒酿酱香无油焖鸡翅")).toBe("酒酿酱香无油煎鸡翅");
    expect(cleanRecipeTitle("黑椒西葫芦-格兰仕“百变金刚”立式电烤箱试用")).toBe("黑椒西葫芦");
    expect(cleanRecipeTitle("养颜快手木瓜椰奶冻 减肥小伙伴也能大口吃甜品")).toBe("木瓜椰奶冻");
    expect(cleanRecipeTitle("「海贼王料理」8人鱼咖啡馆の裙带菜布丁")).toBe("裙带菜布丁");
    expect(cleanRecipeTitle("橄露Gallo经典特级初榨橄榄油试用之红烧素什锦")).toBe("红烧素什锦");
    expect(cleanRecipeTitle("黑暗料理之老干妈意大利面")).toBe("老干妈意大利面");
    expect(cleanRecipeTitle("大喜大牛肉粉试用之酱牛肉")).toBe("酱牛肉");
    expect(cleanRecipeTitle("叉烧-我们都是食肉兽")).toBe("叉烧");
    expect(cleanRecipeTitle("春之味《腌笃鲜》")).toBe("腌笃鲜");
    expect(cleanRecipeTitle("鱼米之乡")).toBe("鱼米之乡");
    expect(cleanRecipeTitle("甜品之一椰浆西米露")).toBe("椰浆西米露");
    expect(cleanRecipeTitle("微波炉版炸鸡翅根")).toBe("炸鸡翅根");
    expect(cleanRecipeTitle("蜜汁 排骨")).toBe("蜜汁排骨");
    expect(cleanRecipeTitle("番茄炒蛋居家必备")).toBe("番茄炒蛋");
    expect(cleanRecipeTitle("早餐 - 香蕉三明治")).toBe("香蕉三明治");
    expect(cleanRecipeTitle("宝宝辅食系列之葱油花卷")).toBe("葱油花卷");
    expect(cleanRecipeTitle("糖酥肉の瑴妈私家")).toBe("糖酥肉");
    expect(cleanRecipeTitle("盐橙−据说是止咳小偏方")).toBe("盐橙");
    expect(cleanRecipeTitle("菁选酱油试用之宫保鸡丁")).toBe("宫保鸡丁");
    expect(cleanRecipeTitle("抹茶小方 VS 咖啡小方")).toBe("抹茶小方");
    expect(cleanRecipeTitle("变身咖啡大师之卡布奇诺")).toBe("卡布奇诺");
    expect(cleanRecipeTitle("凉拌田七")).toBe("凉拌田七");
    expect(cleanRecipeTitle("二月二")).toBe("二月二");
    expect(cleanRecipeTitle("糖醋排骨做法一")).toBe("糖醋排骨");
    expect(cleanRecipeTitle("完美蒸水蛋的独门秘籍")).toBe("蒸水蛋");
    expect(cleanRecipeTitle("糖醋排骨公布全部秘籍")).toBe("糖醋排骨");
    expect(cleanRecipeTitle("附烤鸡翅秘籍")).toBe("烤鸡翅");
    expect(cleanRecipeTitle("附加豌豆凉粉的")).toBe("豌豆凉粉");
    expect(cleanRecipeTitle("附如何炖出一锅鲜美鸡汤")).toBe("鸡汤");
    expect(cleanRecipeTitle("附手指饼干制作方法")).toBe("手指饼干");
    expect(cleanRecipeTitle("最最最喜欢的")).toBe("最最最喜欢的");
    expect(cleanRecipeTitle("烤羊腿自己瞎玩的")).toBe("烤羊腿");
    expect(cleanRecipeTitle("章鱼小丸子简单的")).toBe("章鱼小丸子");
  });

  it("leaves a plain dish name unchanged", () => {
    expect(cleanRecipeTitle("香煎牛肝")).toBe("香煎牛肝");
    expect(cleanRecipeTitle("Pan-Seared Liver")).toBe("Pan-Seared Liver");
  });

  it("applies the strict standard-name rules", () => {
    expect(cleanRecipeTitle("懒人版草莓奶昔")).toBe("草莓奶昔");
    expect(cleanRecipeTitle("简单易学五香卤牛肉")).toBe("五香卤牛肉");
    expect(cleanRecipeTitle("自动烹饪锅简单做红糟鸡")).toBe("红糟鸡");
    expect(cleanRecipeTitle("无洞超级嫩滑鸡蛋羹")).toBe("鸡蛋羹");
    expect(cleanRecipeTitle("其实鱼香肉丝很简单哦^")).toBe("鱼香肉丝");
    expect(cleanRecipeTitle("西红柿炒鸡蛋")).toBe("西红柿炒鸡蛋");
    expect(cleanRecipeTitle("木瓜炒鸡丁")).toBe("木瓜炒鸡丁");
    expect(cleanRecipeTitle("一款炒鸡简单的布朗尼")).toBe("布朗尼");
    expect(cleanRecipeTitle("菁选酱油试用之宫保鸡丁")).toBe("宫保鸡丁");
    expect(cleanRecipeTitle("格兰仕微波炉试用之咖喱时蔬煲")).toBe("咖喱时蔬煲");
    expect(reviewRecipeTitle("甜品")).toEqual({
      title: null,
      needsReview: true,
      reviewReasons: ["标题缺少明确菜名"],
    });
    expect(reviewRecipeTitle("鱼肚汤")).toEqual({
      title: "鱼肚汤",
      needsReview: false,
      reviewReasons: [],
    });
    expect(reviewRecipeTitle("COUSS E5出品").title).toBeNull();
    expect(reviewRecipeTitle("芝士焗饭").title).toBe("芝士焗饭");
    expect(reviewRecipeTitle("霸王肘子").title).toBe("霸王肘子");
  });
});
