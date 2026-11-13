const MODIFIER_PREFIXES = [
  "手把手教你做",
  "手把手教你",
  "一看就会",
  "新手也能做",
  "新手友好",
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
  "酸辣过瘾",
  "超解馋",
  "超浓郁",
  "超好吃",
  "初春必备",
  "夏日必备",
  "冬日必备",
  "秋冬滋补",
  "不上火的",
  "无敌",
  "省事",
].sort((left, right) => right.length - left.length);

const TRAILING_NOISE = /\s+(?:好吃到.*|太香了.*|香到.*|做法(?:大全)?|教程|一学就会.*|赶紧收藏.*)$/u;

export function cleanRecipeTitle(value: string) {
  const original = value.normalize("NFKC").replace(/\s+/g, " ").trim();
  let title = original
    .replace(/#[^#]{1,40}#/gu, " ")
    .replace(/[（(][^）)]{0,24}[）)]/gu, "")
    .replace(/^[【[][^】\]]{1,24}[】\]]\s*/u, "")
    .replace(/\s*[|｜]\s*.*$/u, "")
    .trim();

  const colon = title.match(/^[^：:]{1,18}[：:]\s*(.+)$/u);
  if (colon?.[1]?.trim()) title = colon[1].trim();

  const servingMarker = title.match(/(?:这碗|这道|这份|这盘|这款)\s*(.+)$/u);
  if (servingMarker?.[1]?.trim() && (servingMarker.index ?? 0) > 0) {
    title = servingMarker[1].trim();
  }

  title = title.replace(TRAILING_NOISE, "").trim();
  let changed = true;
  while (changed) {
    changed = false;
    for (const prefix of MODIFIER_PREFIXES) {
      if (title.startsWith(prefix) && title.length > prefix.length + 1) {
        title = title
          .slice(prefix.length)
          .replace(/^[\s·:：-]+/u, "")
          .trim();
        changed = true;
        break;
      }
    }
  }

  return title.replace(/^[\s，,。！!？?~～—]+|[\s，,。！!？?~～—]+$/gu, "") || original;
}
