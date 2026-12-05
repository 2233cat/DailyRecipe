import { describe, expect, it } from "vitest";
import {
  canOrganizeRecipeSteps,
  classifyRecipeStepPhase,
  cleanRecipeStepLines,
  organizeRecipeStepLines,
} from "./recipe-step";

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
    ).toEqual(["混合揉成面团，用手揉35分钟。", "把豆沙分成小团，用擀面杖擀，可以不浪费馅料。"]);
  });

  it("returns an empty array if every row is commentary", () => {
    expect(cleanRecipeStepLines(["成品图", "好好吃", "20分钟"])).toEqual([]);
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
        "口水嗒嗒",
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
    ).toEqual(["油皮部分混合，揉成光滑的面团，用手揉了35分钟。", "使用普通面粉，揉成面团。"]);
  });

  it("preserves operational warnings, temperatures and timings", () => {
    const steps = [
      "烤箱预热180度，烤15分钟，注意观察上色。",
      "如果豆角没熟，需要继续翻炒至完全熟透。",
      "生抽用量很少，因为猪耳已经卤过，有咸味。",
      "水开后煮1~2分钟后捞出。",
      "静置10min（可选）。",
      "表面金黄即可。",
      "20g牛奶",
      "半小勺盐",
      "蛋挞皮解冻，常温下半小时左右。",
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

  it("follows the strict personal-experience conversion rules", () => {
    expect(
      cleanRecipeStepLines([
        "我用的普通面粉，揉成面团。",
        "我家没有保鲜袋，我用的两个食品袋，记得扎紧。",
        "要有耐心，继续揉15分钟。",
        "记得放冰箱。",
        "这个根据个人口味加糖。",
        "喜欢更辣可增加辣椒。",
        "水量不足时补加热水。",
        "将浆糊装进裱花袋，我家没有，我用的两个保鲜袋，挤入烤盘。",
        "我加了一点糖打发。",
      ]),
    ).toEqual([
      "使用普通面粉，揉成面团。",
      "没有保鲜袋时，可用两个食品袋代替并扎紧。",
      "继续揉15分钟。",
      "放入冰箱。",
      "糖量可按口味调整。",
      "喜欢更辣可增加辣椒。",
      "水量不足时补加热水。",
      "将浆糊装进裱花袋，可用两个保鲜袋代替，挤入烤盘。",
      "加了一点糖打发。",
    ]);
  });

  it("retains quantities while removing personal substitutions and status commentary", () => {
    expect(
      cleanRecipeStepLines([
        "排骨熟后装盘摆好，散葱花芝麻。",
        "将它们一起粉碎成细小的微粒。",
        "家里没有纯奶了，只有孩子的QQ星，125ml每盒，用了半盒。蛋黄2个，白糖和炼乳各加一点。",
        "自己嫌麻烦，没有过滤，就用勺子把泡沫舀掉。很好打的。",
      ]),
    ).toEqual([
      "排骨熟后装盘摆好，散葱花芝麻。",
      "将它们一起粉碎成细小的微粒。",
      "使用QQ星，125ml每盒，用量半盒。蛋黄2个，白糖和炼乳各加一点。",
      "没有过滤，就用勺子把泡沫舀掉。",
    ]);
  });

  it("keeps useful actions that were previously hidden by status or completion wording", () => {
    expect(
      cleanRecipeStepLines([
        "颜色很好，馅不要放入太多。",
        "2勺植物油烧热，浇在葱姜蒜上。",
        "把线剪断，并系紧。",
        "将六根牙签戳6颗蓝莓。",
        "过筛2次，使粉质更均匀。",
        "成品放在冰箱冷藏。",
        "好漂亮然后烤箱预热180度烤30分钟。",
        "成品要求：中间空心，长度5cm以下。",
        "图片太少了 没有来得及照 其实方法很简单 把苦瓜切段并挖空。",
        "反复重复至面糊完成。",
        "加入麦芽糖，这个根据个人口味加量。",
        "翻炒均匀，完成。",
        "这个有点费刀工了，其实在参加烹饪比赛 轻轻地用刀把豆腐切片。",
      ]),
    ).toEqual([
      "馅不要放入太多。",
      "2勺植物油烧热，浇在葱姜蒜上。",
      "把线剪断，并系紧。",
      "将六根牙签戳6颗蓝莓。",
      "过筛2次，使粉质更均匀。",
      "放在冰箱冷藏。",
      "烤箱预热180度烤30分钟。",
      "中间空心，长度5cm以下。",
      "把苦瓜切段并挖空。",
      "反复重复至面糊完成。",
      "加入麦芽糖，用量可按口味调整。",
      "翻炒均匀。",
      "轻轻地用刀把豆腐切片。",
    ]);
  });

  it("keeps operational parentheticals while removing personal commentary parentheses", () => {
    expect(
      cleanRecipeStepLines([
        "放入小乌贼炒一下（乌贼我通常会先处理好，焯水后分袋冷冻，吃时提前解冻即可）。",
        "加入料酒（我觉得可有可无）。",
      ]),
    ).toEqual([
      "放入小乌贼炒一下（乌贼先处理好，焯水后分袋冷冻，吃时提前解冻即可）。",
      "加入料酒。",
    ]);
  });

  it("removes kaomoji and collapses punctuation left by interjections", () => {
    expect(
      cleanRecipeStepLines([
        "骨头都丢掉。哈，不能太小，不然会碎╮(╯▽╰)",
        "放入香菇，哈，翻炒均匀",
        "烤好后装盘☆★",
        "嘻嘻，放入烤箱烤10分钟。",
        "Finally，摆盘凹造型，浓油赤酱很好吃。",
        "忘记了拍图，别拍砖。茄子去皮切成条。",
      ]),
    ).toEqual([
      "骨头都丢掉。不能太小，不然会碎",
      "放入香菇，翻炒均匀",
      "烤好后装盘",
      "放入烤箱烤10分钟。",
      "茄子去皮切成条。",
    ]);
  });

  it("removes photo narration and colloquial praise while keeping operational uses", () => {
    expect(
      cleanRecipeStepLines([
        "再来一张特写。",
        "成品欣赏。",
        "最后就是成品的摸样。",
        "酸酸甜甜特别开胃。",
        "取一张油纸铺在烤盘上。",
        "油不用特别多，五成热时下锅。",
      ]),
    ).toEqual(["取一张油纸铺在烤盘上。", "油不用特别多，五成热时下锅。"]);
  });
});

describe("organizeRecipeStepLines", () => {
  it("orders prep, cooking, seasoning and plating, then merges adjacent cutting steps", () => {
    expect(
      organizeRecipeStepLines([
        "将鸡肉洗净。",
        "锅中倒油，下鸡块煎至金黄。",
        "将鸡肉切块。",
        "把土豆切片。",
        "加盐和生抽调味。",
        "最后装盘。",
      ]).map((step) => [step.phase, step.text]),
    ).toEqual([
      ["prep", "将鸡肉洗净。"],
      ["prep", "将鸡肉切块。把土豆切片。"],
      ["cook", "锅中倒油，下鸡块煎至金黄。"],
      ["season", "加盐和生抽调味。"],
      ["finish", "最后装盘。"],
    ]);
  });

  it("keeps sauce prepared for later in the prep phase", () => {
    expect(classifyRecipeStepPhase("调成酱汁备用。")).toBe("prep");
    expect(classifyRecipeStepPhase("出锅前加盐调味。")).toBe("season");
    expect(classifyRecipeStepPhase("油热之后只放花椒，直到花椒变黑，捞出。")).toBe("cook");
  });

  it("does not reorder steps that mix preparation, cooking and seasoning", () => {
    const steps = [
      "将鳊鱼两面切花刀。锅里放油，放入鳊鱼煎至金黄。",
      "加入盐、生抽和老抽，炖煮至汤汁浓稠。",
    ];
    expect(canOrganizeRecipeSteps(steps)).toBe(false);
    expect(organizeRecipeStepLines(steps).map((step) => step.text)).toEqual(steps);
  });

  it("does not pull seasoning or late marinating steps ahead of cooking", () => {
    expect(
      canOrganizeRecipeSteps([
        "将鸡肉切块。",
        "加入生抽和盐腌制十分钟。",
        "锅中放油，将鸡肉煎熟。",
      ]),
    ).toBe(false);
    expect(
      canOrganizeRecipeSteps(["将鸡肉切块。", "锅中放油，将鸡肉煎熟。", "腌好后冷藏一晚。"]),
    ).toBe(false);
    expect(
      canOrganizeRecipeSteps([
        "南瓜子洗净。",
        "下锅煮二十分钟。",
        "南瓜子盛出晾干。",
        "放入平底锅小火炒至金黄。",
      ]),
    ).toBe(false);
  });
});
