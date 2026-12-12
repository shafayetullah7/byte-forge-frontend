import { describe, expect, it } from "vitest";
import { createEmptyForm, toCreatePlantDto, toUpdatePlantDto } from "./plant-form";

const existingId = "11111111-1111-4111-8111-111111111111";

function formWithThumbnail() {
  const form = createEmptyForm();
  form.thumbnail.id = "thumbnail";
  form.variants[0].id = existingId;
  form.variants[0].inventoryCount = 7;
  form.variants[0].lowStockThreshold = 2;
  return form;
}

describe("plant DTO contracts", () => {
  it("includes stock fields on creation and excludes them on catalog updates", () => {
    const form = formWithThumbnail();
    const create = toCreatePlantDto(form);
    expect(create.variants[0]).toMatchObject({ inventoryCount: 7, trackInventory: true, lowStockThreshold: 2 });
    const update = toUpdatePlantDto(form);
    expect(update.variants[0]).toMatchObject({ id: existingId, translations: { en: { title: "" }, bn: { title: "" } } });
    for (const key of ["inventoryCount", "trackInventory", "lowStockThreshold"]) {
      expect(update.variants[0]).not.toHaveProperty(key);
    }
    expect(create.variants[0].inventoryCount).toBe(7);
  });
  it("does not transmit local IDs for new variants", () => {
    const form = formWithThumbnail();
    form.variants[0].id = "variant-local";
    expect(toUpdatePlantDto(form).variants[0]).not.toHaveProperty("id");
  });
  it("rejects a missing thumbnail rather than asserting it is a string", () => {
    expect(() => toCreatePlantDto(createEmptyForm())).toThrow("Thumbnail ID is required");
  });
});
