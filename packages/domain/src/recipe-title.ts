const MODIFIER_PREFIXES = [
  "手把手教大家",
  "手把手教你做",
  "手把手教你",
  "一看就会",
  "新手也能做",
  "新手友好",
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

const FOOD_TERMS = [
  "鸡翅",
  "鸡腿",
  "鸡胸",
  "鸡胗",
  "鸡块",
  "鸡肉",
  "鸡蛋羹",
  "猪蹄",
  "猪脚",
  "猪圈汤",
  "五花肉",
  "排骨",
  "里脊",
  "香肠",
  "培根",
  "鱿鱼",
  "海蜇",
  "虾仁",
  "鱼头",
  "三文鱼",
  "带鱼",
  "黄鱼",
  "秋刀鱼",
  "咸鱼",
  "鱼块",
  "鱼片",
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
  "丝瓜",
  "黄瓜",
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
  "粉条",
  "粉丝",
  "意面",
  "面条",
  "米饭",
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
  "三样",
  "什锦",
  "三丁",
  "双色",
  "海陆",
  "茶",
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
  "焖",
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
  "活动",
  "福利",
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
];

function stripTitleDecorations(value: string) {
  let title = value
    .normalize("NFKC")
    .replace(/#/gu, "|")
    .replace(/-{2,}/gu, "|")
    .replace(/[—–~～]+/gu, "|")
    .replace(/[！!？?。；;，,、+]/gu, "|")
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
    .replace(/^.*?(?:这碗|这道|这份|这盘|这款)\s*/u, "")
    .replace(/[（(][^）)]*[）)]/gu, " ")
    .replace(/【[^】]*】/gu, " ")
    .replace(/\[[^\]]*\]/gu, " ")
    .replace(/\s+(?:好吃到.*|太香了.*|香到.*|停不下来.*)$/u, "")
    .replace(/\s+\d{4}(?:[.-]\d{1,2}){1,2}$/u, "")
    .replace(/(?:吃起来|做法大全|做法|教程|一学就会|赶紧收藏|哦|啦|哟|吧)$/u, "")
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
  if (candidate.length >= 2 && candidate.length <= 14) score += 3;
  if (candidate.length > 18) score -= candidate.length - 18;
  if (/^[A-Za-z0-9\s-]+$/u.test(candidate)) score -= 6;
  if (/^[\d\s.-]+$/u.test(candidate)) score -= 10;
  return score;
}

export function cleanRecipeTitle(value: string) {
  const normalized = value.normalize("NFKC").replace(/\s+/g, " ").trim();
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

  const cleanedCandidates = candidates
    .map((candidate) => ({ ...candidate, value: stripTitleDecorations(candidate.value) }))
    .filter((candidate) => candidate.value && !candidate.value.includes("|"));
  if (cleanedCandidates.length === 0) return normalized;

  return cleanedCandidates.reduce((best, candidate) =>
    titleScore(candidate.value, candidate.bracket) > titleScore(best.value, best.bracket)
      ? candidate
      : best,
  ).value;
}
