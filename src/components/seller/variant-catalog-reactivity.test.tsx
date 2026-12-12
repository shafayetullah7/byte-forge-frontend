import { render, screen, fireEvent, waitFor } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { VariantCatalogFields, type VariantStore } from "~/routes/(protected)/app/seller/(seller-protected)/products/plants/components/sections/VariantCatalogFields";
import { createEmptyVariant } from "~/lib/types/plant-form";

const { upload, removeUpload } = vi.hoisted(() => ({ upload: vi.fn(), removeUpload: vi.fn(async () => ({ success: true })) }));
vi.mock("@solidjs/router", () => ({ useAction: (action: unknown) => action === "delete-media" ? removeUpload : upload }));
vi.mock("~/lib/media/media.actions", () => ({ uploadMediaAction: "upload-media", deleteMediaAction: "delete-media" }));
vi.mock("~/lib/media/prepare-image-for-upload", () => ({
  prepareImageForUpload: async (file: File) => file,
}));

const t = (key: string) => key;
const noop = () => {};
function variant(id: string, price: number, isBase = false): VariantStore {
  return { ...createEmptyVariant(), id, price, isBase };
}

function mount(initial: VariantStore[], initialFilter?: string) {
  const [variants, setVariants] = createSignal(initial);
  const [filter, setFilter] = createSignal(initialFilter);
  const view = render(() => (
    <VariantCatalogFields
      variants={variants()} setVariants={setVariants}
      addVariant={noop} duplicateVariant={noop} removeVariant={noop}
      errors={{}} growthStageOptions={[]} plantFormOptions={[]}
      variegationOptions={[]} leafDensityOptions={[]} propagationTypeOptions={[]}
      containerTypeOptions={[]} variantFilterId={filter()} t={t} onWarningChange={noop}
    />
  ));
  return { ...view, variants, setVariants, setFilter };
}

describe("variant catalog reactivity", () => {
  it("updates completion and last-base indicator after attribute and base changes", async () => {
    const { setVariants } = mount([variant("a", 10, true)]);
    await flush();
    expect(screen.getByText("64%")).toBeInTheDocument();
    expect(screen.getByText(/atLeastOneBase/)).toBeInTheDocument();
    setVariants(v => v.map(item => ({ ...item, currentHeight: "10cm", isBase: false })));
    await flush();
    expect(screen.getByText("73%")).toBeInTheDocument();
    expect(screen.queryByText(/atLeastOneBase/)).not.toBeInTheDocument();
  });

  it("edits the intended variant after a filtered row changes index", async () => {
    const { container, variants, setVariants, setFilter } = mount([variant("a", 10, true), variant("b", 20)], "b");
    await flush();
    expect(container.querySelector("#variant-1-price")).toHaveValue(20);
    setVariants(v => [v[1], v[0]]);
    await flush();
    const input = container.querySelector("#variant-0-price")!;
    expect(input).toHaveValue(20);
    fireEvent.input(input, { target: { value: "35" } });
    await flush();
    expect(variants().find(item => item.id === "b")?.price).toBe(35);
    expect(variants().find(item => item.id === "a")?.price).toBe(10);
    setFilter("a");
    await flush();
    expect(container.querySelector("#variant-1-price")).toHaveValue(10);
  });

  it("never attaches an in-flight upload to another variant after its original row is removed", async () => {
    let resolve!: (result: { success: true; data: { id: string; url: string } }) => void;
    upload.mockImplementationOnce(() => new Promise(r => { resolve = r; }));
    const { container, variants, setVariants } = mount([variant("a", 10, true), variant("b", 20)]);
    await flush();
    const input = container.querySelector('input[type="file"]')!;
    fireEvent.change(input, { target: { files: [new File(["image"], "photo.png", { type: "image/png" })] } });
    await flush();
    await waitFor(() => expect(upload).toHaveBeenCalled());
    setVariants(v => v.filter(item => item.id !== "a"));
    await flush();
    resolve({ success: true, data: { id: "media-a", url: "https://example.test/a.png" } });
    await flush();
    await waitFor(() => expect(container.querySelector('input[type="file"]')).not.toBeDisabled());
    expect(variants()[0].id).toBe("b");
    expect(variants()[0].mediaIds).toEqual([]);
    await waitFor(() => expect(removeUpload).toHaveBeenCalledWith({ id: "media-a" }));
  });
});
