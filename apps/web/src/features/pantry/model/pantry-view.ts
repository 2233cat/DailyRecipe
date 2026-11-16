export type PantrySectionId =
  "meat" | "produce" | "drinks" | "grains" | "prepared" | "condiments" | "other";

export interface PantrySectionDefinition {
  id: PantrySectionId;
  label: string;
}

export interface PantryUsageFraction {
  label: string;
  value: number;
}

export const PANTRY_SECTIONS: PantrySectionDefinition[] = [
  { id: "meat", label: "肉" },
  { id: "produce", label: "菜" },
  { id: "drinks", label: "饮品" },
  { id: "grains", label: "谷物" },
  { id: "prepared", label: "熟食" },
  { id: "condiments", label: "调料" },
  { id: "other", label: "其他" },
];

export const PANTRY_USAGE_FRACTIONS: PantryUsageFraction[] = [
  { label: "全部", value: 1 },
  { label: "1/2", value: 1 / 2 },
  { label: "1/3", value: 1 / 3 },
  { label: "1/4", value: 1 / 4 },
];

const sectionMatchers: Array<{ id: PantrySectionId; pattern: RegExp }> = [
  { id: "prepared", pattern: /熟食|即食|便当|剩菜|卤味|烤鸡|烧腊|预制/ },
  { id: "condiments", pattern: /调料|调味|酱|酱油|醋|油|盐|糖|香料|味精|鸡精/ },
  { id: "drinks", pattern: /饮品|饮料|牛奶|奶|果汁|茶|咖啡|汽水|可乐|酒/ },
  { id: "grains", pattern: /谷物|粮食|米|面|麦|燕麦|面包|馒头|粉|豆类|杂粮/ },
  { id: "meat", pattern: /肉|牛|猪|羊|鸡|鸭|鹅|鱼|虾|蟹|海鲜|香肠|培根/ },
  { id: "produce", pattern: /蔬菜|水果|菌菇|豆制品|蛋|乳制品|菜|瓜|果|豆腐|葱|姜|蒜/ },
];

export function resolvePantrySection(category: string, ingredientName: string): PantrySectionId {
  const text = `${category} ${ingredientName}`.normalize("NFKC");
  return sectionMatchers.find(({ pattern }) => pattern.test(text))?.id ?? "other";
}

export function remainingAfterUsage(quantity: number, fraction: number) {
  const remaining = quantity * (1 - fraction);
  return Math.abs(remaining) < 0.000001 ? 0 : Math.max(0, remaining);
}

export function formatPantryQuantity(quantity: number) {
  if (quantity === 0) return "0";
  const knownFractions = [
    { value: 1 / 4, label: "1/4" },
    { value: 1 / 3, label: "1/3" },
    { value: 1 / 2, label: "1/2" },
    { value: 2 / 3, label: "2/3" },
    { value: 3 / 4, label: "3/4" },
  ];
  const fraction = knownFractions.find(({ value }) => Math.abs(quantity - value) < 0.001);
  if (fraction) return fraction.label;
  return String(Math.round(quantity * 10) / 10);
}

export function daysUntilExpiry(expiresOn: string, today: string) {
  return Math.ceil(
    (Date.parse(`${expiresOn}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) /
      (24 * 60 * 60 * 1000),
  );
}
