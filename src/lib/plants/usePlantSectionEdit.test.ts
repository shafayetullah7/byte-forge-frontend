import { createRoot, createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import type { PlantDetail } from "~/lib/api/types/seller.types";
import { createEmptyForm } from "~/lib/types/plant-form";

const saveTrigger = vi.fn();
const invalidateAfterSectionSave = vi.fn();

vi.mock("@solidjs/router", () => ({ useAction: () => saveTrigger }));
vi.mock("~/i18n", () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock("~/components/ui/Toast", () => ({ toaster: { success: vi.fn(), error: vi.fn() } }));
vi.mock("~/lib/subscription/subscription-gate-ui", () => ({ showSubscriptionGateToast: vi.fn() }));
vi.mock("./plant-section-actions", () => ({
  savePlantSectionAction: {},
  invalidateAfterSectionSave: (...args: unknown[]) => invalidateAfterSectionSave(...args),
}));
vi.mock("./plant-section-edit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./plant-section-edit")>()),
  validateSection: () => ({}),
}));
vi.mock("~/lib/types/plant-form", async (importOriginal) => {
  const actual = await importOriginal<typeof import("~/lib/types/plant-form")>();
  return { ...actual, fromPlantDetailToForm: () => actual.createEmptyForm() };
});

const { usePlantSectionEdit } = await import("./usePlantSectionEdit");

describe("usePlantSectionEdit when the route is reused for another plant", () => {
  it("discards the open draft and saves to the current plant", async () => {
    saveTrigger.mockResolvedValue({ success: true });
    const [plantId, setPlantId] = createSignal("plant-a");
    const plant = () => ({ id: plantId() }) as unknown as PlantDetail;
    const { edit, dispose } = createRoot(dispose => ({ edit: usePlantSectionEdit(plantId, plant), dispose }));

    edit.startEdit("identity");
    flush();
    expect(edit.isEditing("identity")).toBe(true);

    setPlantId("plant-b");
    flush();
    expect(edit.editingSectionId()).toBeNull();
    expect(edit.hasDraft()).toBe(false);

    await edit.saveForm("identity", createEmptyForm());
    expect(saveTrigger).toHaveBeenCalledWith(expect.objectContaining({ plantId: "plant-b", sectionId: "identity" }));
    expect(invalidateAfterSectionSave).toHaveBeenCalledWith("plant-b", "identity");
    dispose();
  });
});
