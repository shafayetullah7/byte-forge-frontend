import { describe, expect, it, vi } from "vitest";
import {
  GROWTH_STAGE, PLANT_FORM, VARIEGATION, LEAF_DENSITY, PROPAGATION_TYPE, CONTAINER_TYPE,
} from "~/lib/api/types/seller.types";
import {
  getGrowthStageLabel, getPlantFormLabel, getVariegationLabel,
  getLeafDensityLabel, getPropagationLabel, getContainerTypeLabel,
} from "./plant-display";

describe("seller variant labels", () => {
  const cases = [
    { label: getGrowthStageLabel, value: GROWTH_STAGE.SEEDLING, fallback: "Seedling", key: "stageSeedling" },
    { label: getPlantFormLabel, value: PLANT_FORM.UPRIGHT, fallback: "Upright", key: "formUpright" },
    { label: getVariegationLabel, value: VARIEGATION.NONE, fallback: "None", key: "varNone" },
    { label: getLeafDensityLabel, value: LEAF_DENSITY.SPARSE, fallback: "Sparse", key: "densitySparse" },
    { label: getPropagationLabel, value: PROPAGATION_TYPE.CUTTING, fallback: "Cutting", key: "propCutting" },
    { label: getContainerTypeLabel, value: CONTAINER_TYPE.NURSERY_POT, fallback: "Nursery Pot", key: "contNurseryPot" },
  ];

  it("preserves known English fallbacks and translation keys", () => {
    const translate = (key: string) => key;
    for (const { label, value, fallback, key } of cases) {
      expect(label(value)).toBe(fallback);
      expect(label(value, translate)).toBe(`seller.products.newPlant.${key}`);
    }
  });

  it("does not translate unknown, missing or inherited values", () => {
    const translate = vi.fn((key: string) => key);
    for (const { label } of cases) {
      for (const value of [null, undefined, "", "UNKNOWN", "constructor", "__proto__", "toString"]) {
        expect(label(value)).toBe("—");
        expect(label(value, translate)).toBe("—");
      }
    }
    expect(translate).not.toHaveBeenCalled();
  });
});
