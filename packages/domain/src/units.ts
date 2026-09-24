export interface NormalizedMeasurement {
  quantity: number | null;
  unit: string | null;
  converted: boolean;
}

const unitAliases: Record<string, string> = {
  g: "g",
  gm: "g",
  gram: "g",
  grams: "g",
  克: "g",
  千克: "kg",
  公斤: "kg",
  kg: "kg",
  kilogram: "kg",
  kilograms: "kg",
  ml: "mL",
  milliliter: "mL",
  milliliters: "mL",
  毫升: "mL",
  l: "L",
  liter: "L",
  liters: "L",
  升: "L",
  个: "piece",
  枚: "piece",
  只: "piece",
  粒: "piece",
  根: "piece",
  片: "piece",
  piece: "piece",
  pieces: "piece",
  盒: "box",
  carton: "box",
  cartons: "box",
  袋: "bag",
  bag: "bag",
  bags: "bag",
  瓶: "bottle",
  bottle: "bottle",
  bottles: "bottle",
  罐: "can",
  can: "can",
  cans: "can",
  包: "pack",
  pack: "pack",
  packs: "pack",
};

export function normalizeUnit(value: string | null | undefined) {
  const normalized = value?.normalize("NFKC").trim().toLowerCase();
  if (!normalized) return null;
  return unitAliases[normalized] ?? value!.normalize("NFKC").trim();
}

export function parseMeasurement(value: string | null | undefined) {
  if (!value) return null;
  const match = /^(\d+(?:\.\d+)?)\s*([a-zA-Z\u4e00-\u9fff]+)$/.exec(value.normalize("NFKC").trim());
  if (!match) return null;
  return {
    quantity: Number(match[1]),
    unit: normalizeUnit(match[2]),
  };
}

export function normalizeMeasurement(input: {
  quantity: number | null;
  unit: string | null;
  netContent: string | null;
}): NormalizedMeasurement {
  let quantity = input.quantity;
  let unit = normalizeUnit(input.unit);
  let converted = false;

  if (quantity === null || unit === null) {
    const parsed = parseMeasurement(input.netContent);
    if (parsed && parsed.quantity !== null && parsed.unit !== null) {
      quantity = quantity ?? parsed.quantity;
      unit = unit ?? parsed.unit;
      converted = true;
    }
  }

  if (quantity !== null && unit === "kg") {
    quantity *= 1000;
    unit = "g";
    converted = true;
  }
  if (quantity !== null && unit === "L") {
    quantity *= 1000;
    unit = "mL";
    converted = true;
  }

  return { quantity, unit, converted };
}
