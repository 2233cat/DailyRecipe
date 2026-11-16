import { describe, expect, it } from "vitest";
import { cleanRecipeStepLines } from "./recipe-step";

describe("cleanRecipeStepLines", () => {
  it("removes commentary-only steps and conversational endings", () => {
    expect(
      cleanRecipeStepLines([
        "大火收汁就大功告成了。",
        "香气扑鼻有木有？",
        "淋上酱汁就可以吃啦！好美味！",
        "成品图~好好吃~",
        "谢谢大家观看。",
      ]),
    ).toEqual(["大火收汁即可。", "淋上酱汁即可食用。"]);
  });

  it("keeps actionable instructions while removing filler words", () => {
    expect(
      cleanRecipeStepLines([
        "其实先把鸡蛋打散备用。",
        "放入蒸锅蒸10分钟哦。",
        "最后撒上葱花即可出锅啦～",
      ]),
    ).toEqual(["先把鸡蛋打散备用。", "放入蒸锅蒸10分钟。", "最后撒上葱花即可出锅"]);
  });

  it("deduplicates repeated steps", () => {
    expect(cleanRecipeStepLines(["水开后蒸6分钟。", "水开后蒸6分钟。", "取出装盘。"])).toEqual([
      "水开后蒸6分钟。",
      "取出装盘。",
    ]);
  });

  it("removes personal commentary embedded inside an actionable step", () => {
    expect(
      cleanRecipeStepLines([
        "混合揉成面团，我没用和面机，懒得拿了，用手揉35分钟，事实证明不要偷懒。",
        "把豆沙分成小团，小贴士：用擀面杖擀，可以不浪费馅料，如今材料越来越贵。",
      ]),
    ).toEqual(["混合揉成面团，用手揉35分钟。", "把豆沙分成小团。"]);
  });

  it("keeps the original steps if every row is commentary", () => {
    expect(cleanRecipeStepLines(["成品图", "好好吃"])).toEqual(["成品图", "好好吃"]);
  });

  it("removes conversational serving notes and image commentary", () => {
    expect(
      cleanRecipeStepLines([
        "取出装盘。",
        "开动喽。",
        "开餐啦",
        "味道好极了。",
        "内部照，看着都很酥。",
        "很可爱。",
        "手指棒赞赞的。",
        "关注公众号获取更多食谱。",
      ]),
    ).toEqual(["取出装盘。"]);
  });

  it("removes story fragments and promotional tails from cooking instructions", () => {
    expect(
      cleanRecipeStepLines([
        "油皮部分混合，揉成光滑的面团，用手揉了35分钟成图片状。so。",
        "我用的是普通面粉，揉成面团。第一次做，真好吃。",
        "出锅啦，汤浓香甜。太棒了，根本停不下来。",
      ]),
    ).toEqual([
      "油皮部分混合，揉成光滑的面团，用手揉了35分钟。",
      "使用普通面粉，揉成面团。",
      "出锅。",
    ]);
  });

  it("preserves operational warnings, temperatures and timings", () => {
    const steps = [
      "烤箱预热180度，烤15分钟，注意观察上色。",
      "如果豆角没熟，需要继续翻炒至完全熟透。",
      "生抽用量很少，因为猪耳已经卤过，有咸味。",
      "水开后煮1~2分钟后捞出。",
      "静置10min（可选）。",
    ];
    expect(cleanRecipeStepLines(steps)).toEqual(steps);
  });

  it("removes emoticons and personal quantities while retaining the useful tip", () => {
    expect(
      cleanRecipeStepLines([
        "撒料搅拌均匀，放入少量水。",
        "我的水有点放多了T^T腌好后最好放冰箱冷藏一宿，我们着急吃只腌了三个小时，个人感觉不是很入味(ಥ_ಥ)",
        "豆果美食买的奥尔良烤肉料O(∩_∩)O",
      ]),
    ).toEqual(["撒料搅拌均匀，放入少量水。", "腌好后最好放冰箱冷藏一宿"]);
  });

  it("removes opinion sentences but keeps useful tips and preparation actions", () => {
    expect(
      cleanRecipeStepLines([
        "开中小火煎熟。",
        "成品还是挺好看哒我觉得。",
        "后来我觉得吐司不用裁成圆形。",
        "小贴士：土豆事先用水洗去淀粉。",
        "把鱼腌制几分钟（料酒个人觉得可有可无）。",
        "So easy。",
      ]),
    ).toEqual(["开中小火煎熟。", "土豆事先用水洗去淀粉。", "把鱼腌制几分钟。"]);
  });

  it("removes image narration while retaining the instruction that follows", () => {
    expect(
      cleanRecipeStepLines([
        "先上一个成品图。",
        "直接发成品图，把鸡翅放入烤箱烤20分钟。",
        "最后在上两张美图供大家流口水。",
        "我连成品图都没敢多拍。",
        "相信你也能做得很好。",
        "爱家人，爱烘焙，关注公众号获取食谱。",
        "微波小贴士：请使用中火加热。",
      ]),
    ).toEqual(["把鸡翅放入烤箱烤20分钟。", "请使用中火加热。"]);
  });

  it("removes promotional sentences and English filler endings", () => {
    expect(
      cleanRecipeStepLines([
        "但是这个比较有技巧so这是叫手残党的帖子。所以取一个保鲜袋。",
        "只要你关注公众号就会有更多食谱。",
        "倒入牛奶蒸10分钟就OK啦 so easy。",
      ]),
    ).toEqual(["取一个保鲜袋。", "倒入牛奶蒸10分钟。"]);
  });
});
