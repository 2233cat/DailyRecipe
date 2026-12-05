const MODIFIER_PREFIXES = [
  "懒媳妇私房菜",
  "宝宝辅食微课堂",
  "辅食微课堂",
  "食尚争霸",
  "上班族必备十分钟快手",
  "变身咖啡大师",
  "完美",
  "附加",
  "如何炖出一锅鲜美",
  "瘦身健身必备美味",
  "瘦身健身必备",
  "瘦身",
  "宫廷",
  "美容",
  "宝宝版",
  "宝宝辅食系列",
  "一岁以内宝宝",
  "宝宝营养餐",
  "家庭版",
  "自家版",
  "美国版",
  "轻松版",
  "无酱油版",
  "少油版",
  "加肉版",
  "早餐",
  "零食",
  "评测",
  "美味",
  "儿时的味道",
  "家的味道",
  "幸福味道",
  "丹麦经典饮食",
  "PK酒店",
  "酒店",
  "微波炉版",
  "微波炉",
  "空气炸锅版",
  "空气炸锅",
  "电饭锅版",
  "电饭锅",
  "电饭煲版",
  "电饭煲",
  "免烤箱",
  "电烤箱版",
  "电烤箱",
  "烤箱版",
  "烤箱",
  "电饼铛版",
  "电饼铛",
  "自制宝宝",
  "宝宝",
  "必备",
  "养生",
  "减肥餐",
  "手把手教大家",
  "手把手教你做",
  "手把手教你",
  "教你一道",
  "教你做",
  "一看就会",
  "新手也能做",
  "新手友好",
  "养颜",
  "Q弹软糯魔法",
  "Q弹软糯",
  "Q弹",
  "软糯",
  "魔法",
  "好吃到没朋友",
  "下饭神器",
  "超级下饭",
  "超下饭",
  "太下饭",
  "巨下饭",
  "超简单省事",
  "超简单",
  "十分钟搞定",
  "简单易做",
  "零失败",
  "妈妈牌",
  "奶奶牌",
  "外婆牌",
  "老爸牌",
  "懒人版",
  "懒人",
  "快手",
  "快速",
  "秘制",
  "私房",
  "独家",
  "招牌",
  "经典",
  "正宗",
  "地道",
  "网红",
  "爆款",
  "家常版",
  "家常",
  "自制",
  "健康",
  "低脂",
  "减脂",
  "营养",
  "美味",
  "香喷喷",
  "香气四溢",
  "酸甜可口",
  "百吃不厌",
  "百吃不腻",
  "酸辣过瘾",
  "超解馋",
  "超浓郁",
  "超好吃",
  "初春必备",
  "夏日必备",
  "冬日必备",
  "秋冬滋补",
  "不上火的",
  "非油炸版",
  "无敌",
  "省事",
].sort((left, right) => right.length - left.length);

const STRICT_NOISE_TERMS = [
  "自动烹饪锅简单做",
  "为宝宝做辅食",
  "个月宝宝磨牙",
  "一款",
  "炒鸡简单",
  "自创",
  "菜男",
  "宿舍党",
  "上班族",
  "好吃到没朋友",
  "居家必备",
  "到没朋友",
  "简单易学",
  "超简单省事",
  "完整版",
  "步骤详细",
  "制作方法",
  "一次成功",
  "超下饭",
  "好吃到爆",
  "到爆",
  "简单做",
  "简单",
  "简易",
  "懒人版",
  "懒人",
  "快手",
  "零失败",
  "超级",
  "无敌",
  "秘制",
  "正宗",
  "招牌",
  "网红",
  "爆款",
  "营养",
  "养生",
  "健康版",
  "健康",
  "低脂",
  "减脂",
  "无洞",
  "嫩滑",
  "超嫩",
  "超绵",
  "香软",
  "超软",
  "香浓",
  "美味",
  "好吃",
  "下饭",
  "开胃",
  "利器",
  "必备",
  "详细",
  "好看",
  "又的",
  "伏天",
  "重口味",
  "新手",
  "一次",
  "成功",
  "教程",
  "有图",
  "附教程",
  "看图做",
  "测评报告",
  "秘方",
  "出品",
  "豆果",
].sort((left, right) => right.length - left.length);

const STRICT_NOISE_PATTERN = new RegExp(STRICT_NOISE_TERMS.join("|"), "gu");

const FOOD_TERMS = [
  "鸡翅",
  "鸡翅根",
  "鸡扒",
  "羊腿",
  "肥牛",
  "海参",
  "龙利鱼",
  "兔肉",
  "春笋",
  "芦菔",
  "鸡腿",
  "鸡胸",
  "鸡胗",
  "鸡块",
  "鸡肉",
  "牛肉",
  "猪肉",
  "羊肉",
  "鸡蛋羹",
  "腌笃鲜",
  "猪蹄",
  "猪脚",
  "猪圈汤",
  "五花肉",
  "酥肉",
  "排骨",
  "里脊",
  "香肠",
  "叉烧",
  "杂蔬",
  "培根",
  "鱿鱼",
  "海蜇",
  "裙带菜",
  "蚝烙",
  "虾仁",
  "鱼头",
  "三文鱼",
  "带鱼",
  "黄鱼",
  "秋刀鱼",
  "咸鱼",
  "鱼块",
  "鱼片",
  "棒骨",
  "鸡肉片",
  "肉丸",
  "肉饼",
  "肉丝",
  "肉片",
  "扣肉",
  "炸茄盒",
  "豆腐干",
  "豆腐",
  "豆干",
  "豆芽",
  "豆角",
  "土豆丝",
  "土豆片",
  "土豆泥",
  "土豆",
  "茄子",
  "西红柿",
  "番茄",
  "西兰花",
  "西葫芦",
  "花菜",
  "菜花",
  "菠菜",
  "白菜",
  "青菜",
  "芹菜",
  "香菜",
  "韭菜",
  "青椒",
  "辣椒",
  "蒜薹",
  "秋葵",
  "冬瓜",
  "南瓜",
  "芋头",
  "丝瓜",
  "黄瓜",
  "木瓜",
  "椰奶",
  "椰浆",
  "萝卜",
  "胡萝卜",
  "莲藕",
  "藕带",
  "山药",
  "玉米",
  "豌豆",
  "毛豆",
  "蘑菇",
  "口蘑",
  "香菇",
  "木耳",
  "银耳",
  "绿豆",
  "黄豆",
  "花生",
  "烧饼",
  "莲蓉",
  "章鱼小丸子",
  "核桃",
  "桃酥",
  "饼干",
  "三明治",
  "肠粉",
  "薯条",
  "虾米",
  "蛋挞",
  "披萨",
  "吐司",
  "面包",
  "蛋糕",
  "麻薯",
  "馄饨",
  "土司",
  "腰花",
  "寿司",
  "馅饼",
  "花卷",
  "豆苗",
  "北豆腐",
  "腐竹",
  "老婆饼",
  "温泉蛋",
  "磨牙棒",
  "粉条",
  "凉粉",
  "粉丝",
  "意面",
  "意大利面",
  "面条",
  "米饭",
  "西米露",
  "馒头",
  "炒饭",
  "粥",
  "汤",
  "羹",
  "饼",
  "包",
  "饺",
  "丸",
  "卷",
  "糕",
  "粿",
  "沙拉",
  "甜品",
  "布丁",
  "三样",
  "什锦",
  "三丁",
  "双色",
  "海陆",
  "茶",
  "抹茶",
  "咖啡",
  "卡布奇诺",
  "鸡蛋",
  "鸭",
  "鹅",
  "鸡",
  "牛",
  "羊",
  "猪",
  "鱼",
  "虾",
  "蟹",
  "肉",
  "菜",
];

const COOKING_TERMS = [
  "红烧",
  "糖醋",
  "清炒",
  "凉拌",
  "干煸",
  "生焗",
  "咖喱",
  "焖",
  "闷",
  "炖",
  "蒸",
  "煮",
  "煎",
  "炸",
  "烤",
  "炒",
  "拌",
  "卤",
  "煲",
];

const PROMO_TERMS = [
  "试用",
  "试用报告",
  "试用菜谱",
  "活动",
  "福利",
  "课堂",
  "微课堂",
  "关注",
  "公众号",
  "必备",
  "绝配",
  "杀手",
  "诱惑",
  "停不下来",
  "没够儿",
  "厨房",
  "做法",
  "教程",
  "菜谱",
  "爆表",
  "味道",
  "美容",
  "养生",
  "减肥",
  "年夜饭",
  "舌尖",
  "大菜",
  "私房炒菜",
  "电烤箱",
  "烤箱",
  "微波炉",
  "电饼铛",
  "破壁机",
  "面包机",
  "据说",
  "没想到",
  "原来",
  "这样做",
  "不仅",
  "还能",
  "变瘦",
  "小伙伴",
  "赶紧",
  "赶快",
  "试试",
  "收藏",
  "转发",
  "评论",
  "精致版",
  "好吃的不得了",
  "既美味",
  "又能",
  "会客聚餐",
  "一个人的减肥午餐",
];

const TITLE_CONNECTORS =
  /(?:自动烹饪锅简单做|一岁宝宝食谱|宝宝辅食系列之|宝宝辅食系列|试用报告之|试用报告|试用菜谱|试用之|试用|宝宝辅食微课堂|辅食微课堂|宝宝辅食|宝宝食谱|宝宝餐|宝宝零食|教你做好|教你做|教你|分分钟|减肥小伙伴|减肥餐|日料|在家尝|私房菜|私家|系列之|系列|川菜|湘菜|粤菜|鲁菜|苏菜|浙菜|闽菜|徽菜|东北菜|VS|PK|の|之)/giu;

const BRAND_AND_TOOL =
  /(?:长帝|格兰仕|东菱|松下|美的|九阳|柏翠|ACA|COUSS|Kitty)[A-Za-z0-9.·°-]*|(?:菁选酱油|橄露(?:Gallo)?[^之—-]{0,30}|美的蒸宝宝|烘焙节|互联网|行业首款|电烤箱[A-Z0-9-]*|烤箱版?|微波炉版?|空气炸锅版?|电饭锅版?|电饭煲版?|面包机版?|料理棒版?|免烤箱版?|无烤箱版)/giu;

const CATEGORY_ONLY_TITLE =
  /^(?:甜品|甜点|蛋糕|面包|饼干|早餐|汤|菜|食谱|美食|零食|饮品|主食|家常菜|下饭菜|下酒菜|拿手菜|学做菜|补脑菜|便当|夜宵|下午茶)$/u;

const GENERIC_FOOD_TERMS = new Set([
  "甜品",
  "茶",
  "汤",
  "羹",
  "饼",
  "包",
  "饺",
  "丸",
  "卷",
  "糕",
  "粿",
  "沙拉",
  "鸡",
  "鸭",
  "鹅",
  "牛",
  "羊",
  "猪",
  "鱼",
  "虾",
  "蟹",
  "肉",
  "菜",
]);

function stripTitleDecorations(value: string) {
  let title = value
    .normalize("NFKC")
    .replace(/➕/gu, "|")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/[「」『』“”‘’]/gu, "")
    .replace(/^[A-Za-zÀ-ÿ\s'.&-]{3,}(?=[\u3400-\u9fff])/u, "")
    .replace(/#/gu, "|")
    .replace(BRAND_AND_TOOL, "|")
    .replace(STRICT_NOISE_PATTERN, "")
    .replace(/超(?=[低软香嫩好美简快])/gu, "")
    .replace(/^超(?=[\u3400-\u9fff])/u, "")
    .replace(/^版(?=[\u3400-\u9fff])/u, "")
    .replace(/^最(?=的|简)/u, "")
    .replace(/^绝对(?=的)/u, "")
    .replace(/宝宝(?=烤箱|辅食|食谱|餐|零食|蛋糕|面包|饼干)/gu, "")
    .replace(/宝宝(?=$|[\s|])/gu, "")
    .replace(/给(?:宝宝|孩子)(?:吃|做)的?/gu, "")
    .replace(/适合(?:宝宝|孩子)(?:吃|做)?的?/gu, "")
    .replace(/^(?:我们|我)(?:在)?(?:家)?(?:吃|爱)/u, "")
    .replace(/^我家/u, "")
    .replace(/^老爸(?=[\u3400-\u9fff]{2,})/u, "")
    .replace(/^妈妈牌/u, "")
    .replace(/^.*?试用(?:报告|菜谱)?之/gu, "|")
    .replace(TITLE_CONNECTORS, "|")
    .replace(/^\d{4}(?=年|开年|月|日)/u, "")
    .replace(/^[（(]?\d+[）).、:：-]\s*/u, "")
    .replace(/^[一二三四五六七八九十百\d]+(?:分钟|小时)(?:版)?/u, "")
    .replace(/^附(?=[^加])/u, "")
    .replace(/(?<=[\u3400-\u9fff])\s*[-—–−~～]+\s*(?=[\u3400-\u9fff])/gu, "|")
    .replace(/(?<=[\u3400-\u9fff])\s+(?=[A-Za-z])/gu, "|")
    .replace(/(?<=[A-Za-z])\s+(?=[\u3400-\u9fff])/gu, "|")
    .replace(/[！!？?。；;，,、+&→·…]/gu, "|")
    .replace(/\.{1,}/gu, "|")
    .replace(/[:：_]/gu, "|")
    .replace(/\s+/gu, " ")
    .trim();

  let changed = true;
  while (changed) {
    changed = false;
    for (const prefix of MODIFIER_PREFIXES) {
      if (title.startsWith(prefix) && title.length > prefix.length + 1) {
        title = title
          .slice(prefix.length)
          .replace(/^[\s·:：|-]+/u, "")
          .trim();
        changed = true;
        break;
      }
    }
  }

  return title
    .replace(/^之(?:[一二三四五六七八九十]\d*)?/u, "")
    .replace(/^的/u, "")
    .replace(/^(?:其实|据说|没想到|原来|今天|这次|分享|教你|给大家)[，,\s]*/u, "")
    .replace(/^.*?(?:这碗|这道|这份|这盘|这款)\s*/u, "")
    .replace(/[（(][^）)]*[）)]/gu, " ")
    .replace(/【[^】]*】/gu, " ")
    .replace(/\[[^\]]*\]/gu, " ")
    .replace(/《[^》]*》/gu, " ")
    .replace(/\s+(?:好吃到.*|太香了.*|香到.*|停不下来.*)$/u, "")
    .replace(/\s+\d{4}(?:[.-]\d{1,2}){1,2}$/u, "")
    .replace(/(?:吃起来|做法大全|做法|教程|一学就会|赶紧收藏|哦|啦|哟|吧)$/u, "")
    .replace(
      /(?:自己瞎玩的|简单的|的独门秘籍|公布全部秘籍|制作方法|的技巧|的味道|居家必备|全家必备|年夜饭必备|测评报告[一二三四五六七八九十]?|做法[一二三四五六七八九十]?|经典|达人版|升级版|版|秘籍|的)$/u,
      "",
    )
    .replace(/养生(?=[汤粥菜饭羹])/gu, "")
    .replace(
      /\s+(?:宝宝|我家|我们|大家|孩子|儿童|学龄|\d+岁|一岁|新手|适合|详细|酸酸甜甜|夏季|冬季|减肥|减脂|低脂|营养|美容|健康|简单营养|浪漫|亲爱的|私房|原创|食谱|教程|大赏|福利|必备|首选|福音|秘诀|技巧|伴侣|味道|做出来|教你|赶紧|赶快|收藏|转发).*$/u,
      "",
    )
    .replace(/(?<=[\u3400-\u9fff])\s+(?=[\u3400-\u9fff])/gu, "")
    .replace(/^[\s/／|]+/u, "")
    .replace(/很(?=[哦啦哟吧呀^~!！?])/gu, "")
    .replace(/[哦啦哟吧呀]+[\s^~!！?]*$/u, "")
    .replace(/^[\s，,。！!？?~～—|-]+|[\s，,。！!？?~～—|-]+$/gu, "")
    .trim();
}

function titleScore(candidate: string, bracketCandidate: boolean) {
  if (!candidate) return Number.NEGATIVE_INFINITY;

  let score = bracketCandidate ? 2 : 0;
  for (const term of FOOD_TERMS) {
    if (candidate.includes(term)) score += term.length >= 2 ? 3 : 1;
  }
  for (const term of COOKING_TERMS) {
    if (candidate.includes(term)) score += 1;
  }
  for (const term of PROMO_TERMS) {
    if (candidate.includes(term)) score -= 6;
  }
  for (const term of STRICT_NOISE_TERMS) {
    if (candidate.includes(term)) score -= 6;
  }
  if (candidate.length >= 2 && candidate.length <= 14) score += 3;
  if (candidate.length > 14) score -= candidate.length - 14;
  if (GENERIC_FOOD_TERMS.has(candidate)) score -= 6;
  if (/^(?:据说|没想到|原来|今天|这次|分享|教你|我爱|我家)/u.test(candidate)) score -= 8;
  if (/(?:这样做|不仅|还能|赶紧|赶快|试试|收藏|转发|关注|公众号|课堂)/u.test(candidate)) {
    score -= 8;
  }
  if (/^[A-Za-z0-9\s-]+$/u.test(candidate)) score -= 6;
  if (/^[\d\s.-]+$/u.test(candidate)) score -= 10;
  return score;
}

export function cleanRecipeTitle(value: string) {
  const normalized = value.normalize("NFKC").replace(/\s+/g, " ").trim();
  const connectedSegments = normalized.split(/(?:VS|PK|の|之)/iu);
  if (
    !/试用(?:报告|菜谱)?之/u.test(normalized) &&
    connectedSegments.length > 1 &&
    connectedSegments.every(
      (segment) =>
        !FOOD_TERMS.some((term) => !GENERIC_FOOD_TERMS.has(term) && segment.includes(term)) &&
        !COOKING_TERMS.some((term) => segment.includes(term)),
    )
  ) {
    return normalized;
  }
  const candidates: Array<{ value: string; bracket: boolean }> = [
    { value: normalized, bracket: false },
  ];
  const withoutBrackets = normalized
    .replace(/[（(][^）)]{0,24}[）)]/gu, "|")
    .replace(/【([^】]{2,24})】/gu, (_match, content: string) => {
      candidates.push({ value: content, bracket: true });
      return "|";
    })
    .replace(/\[([^\]]{2,24})\]/gu, (_match, content: string) => {
      candidates.push({ value: content, bracket: true });
      return "|";
    })
    .replace(/《([^》]{2,24})》/gu, (_match, content: string) => {
      candidates.push({ value: content, bracket: true });
      return "|";
    });

  for (const segment of stripTitleDecorations(withoutBrackets).split("|")) {
    const candidate = stripTitleDecorations(segment);
    if (!candidate) continue;

    const modifierIndex = candidate.lastIndexOf("的");
    if (modifierIndex >= 2 && modifierIndex < candidate.length - 2) {
      const afterModifier = stripTitleDecorations(candidate.slice(modifierIndex + 1));
      if (titleScore(afterModifier, false) >= titleScore(candidate, false)) {
        candidates.push({ value: afterModifier, bracket: false });
      }
    }
    candidates.push({ value: candidate, bracket: false });
  }

  if (/[\u3400-\u9fff]/u.test(normalized)) {
    let whitespaceIndex = normalized.indexOf(" ");
    while (whitespaceIndex > 1) {
      candidates.push({ value: normalized.slice(0, whitespaceIndex), bracket: false });
      whitespaceIndex = normalized.indexOf(" ", whitespaceIndex + 1);
    }
  }

  const narrativeTailIndex = normalized.search(
    /\s+(?:宝宝|我家|我们|大家|孩子|儿童|学龄|\d+岁|一岁|新手|适合|详细|酸酸甜甜|夏季|冬季|减肥|减脂|低脂|营养|美容|健康|简单营养|浪漫|亲爱的|私房|原创|食谱|教程|大赏|福利|必备|首选|福音|秘诀|技巧|伴侣|味道|做出来|教你|赶紧|赶快|收藏|转发)/u,
  );
  if (narrativeTailIndex > 1) {
    candidates.push({ value: normalized.slice(0, narrativeTailIndex), bracket: false });
  }

  const segments = stripTitleDecorations(withoutBrackets).split("|");
  for (const segment of segments) {
    const candidate = stripTitleDecorations(segment);
    if (
      /(?:据说|没想到|原来|这样做|不仅|还能|吃了|变瘦|不一定要|教你|我爱|我家|宝宝都)/u.test(
        candidate,
      )
    ) {
      for (const term of FOOD_TERMS) {
        if (GENERIC_FOOD_TERMS.has(term)) continue;
        const termIndex = candidate.lastIndexOf(term);
        if (termIndex < 0) continue;

        candidates.push({
          value: candidate.slice(termIndex, termIndex + term.length),
          bracket: false,
        });
      }
    }
  }

  const cleanedCandidates = candidates
    .map((candidate) => ({ ...candidate, value: stripTitleDecorations(candidate.value) }))
    .filter((candidate) => candidate.value && !candidate.value.includes("|"));
  if (cleanedCandidates.length === 0) return normalized;

  const best = cleanedCandidates.reduce((currentBest, candidate) =>
    titleScore(candidate.value, candidate.bracket) >
    titleScore(currentBest.value, currentBest.bracket)
      ? candidate
      : currentBest,
  ).value;

  const bestHasDishSignal =
    FOOD_TERMS.some((term) => !GENERIC_FOOD_TERMS.has(term) && best.includes(term)) ||
    COOKING_TERMS.some((term) => best.includes(term));
  if (normalized.endsWith("的") && !bestHasDishSignal) return normalized;

  return normalized.includes("之") &&
    best.startsWith("一") &&
    FOOD_TERMS.some((term) => !GENERIC_FOOD_TERMS.has(term) && best.slice(1).includes(term))
    ? best.slice(1)
    : best;
}

export function reviewRecipeTitle(value: string) {
  const title = cleanRecipeTitle(value).trim();
  BRAND_AND_TOOL.lastIndex = 0;
  const isBrandOnly = BRAND_AND_TOOL.test(value) && !/[\u3400-\u9fff]/u.test(title);
  const isGenericCategory =
    CATEGORY_ONLY_TITLE.test(title) ||
    /^(?:小[\u3400-\u9fff]{1,2}菜|适合孩子的早餐|宝宝蛋糕)$/u.test(title);

  if (!title || isGenericCategory || isBrandOnly) {
    return {
      title: null,
      needsReview: true,
      reviewReasons: ["标题缺少明确菜名"],
    };
  }

  if (title.length > 16) {
    return {
      title: null,
      needsReview: true,
      reviewReasons: ["标题过长，可能包含多个菜品或无关内容"],
    };
  }

  return {
    title,
    needsReview: false,
    reviewReasons: [],
  };
}
