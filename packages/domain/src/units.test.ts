import { describe, expect, it } from "vitest";
import { normalizeMeasurement, normalizeUnit, parseMeasurement } from "./units";

describe("pantry unit normalization", () => {
  it("maps localized package units to canonical units", () => {
    expect(normalizeUnit("盒")).toBe("box");
    expect(normalizeUnit("cartons")).toBe("box");
    expect(normalizeUnit("千克")).toBe("kg");
  });

  it("parses net content and converts mass and volume to base units", () => {
    expect(parseMeasurement("1 kg")).toEqual({ quantity: 1, unit: "kg" });
    expect(normalizeMeasurement({ quantity: 1, unit: "kg", netContent: null })).toEqual({
      quantity: 1000,
      unit: "g",
      converted: true,
    });
    expect(normalizeMeasurement({ quantity: null, unit: null, netContent: "250 mL" })).toEqual({
      quantity: 250,
      unit: "mL",
      converted: true,
    });
  });
});
