import { fireEvent, render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { AdvancedSelect } from "./AdvancedSelect";

const options = [
  { value: "rose", label: "Rose" },
  { value: "fern", label: "Fern" },
];

const nextTask = () => new Promise(resolve => setTimeout(resolve, 0));

describe("AdvancedSelect toggle", () => {
  // Regression: Solid 2 reads return the previous value until flush, so
  // `setIsOpen(!isOpen()); if (isOpen())` ran the open branch on close.
  it("focuses an empty search box when opening", async () => {
    const { container } = render(() => (
      <AdvancedSelect options={options} value={null} onChange={() => {}} searchPlaceholder="Search plants" />
    ));
    const trigger = container.querySelector<HTMLElement>("div.cursor-pointer")!;

    fireEvent.click(trigger);
    flush();
    await nextTask();
    const search = container.querySelector<HTMLInputElement>('input[placeholder="Search plants"]')!;
    expect(search).toBeTruthy();
    expect(document.activeElement).toBe(search);

    fireEvent.input(search, { target: { value: "fe" } });
    flush();
    expect(container.textContent).not.toContain("Rose");

    fireEvent.click(trigger);
    flush();
    await nextTask();
    expect(container.querySelector('input[placeholder="Search plants"]')).toBeNull();

    fireEvent.click(trigger);
    flush();
    await nextTask();
    const reopened = container.querySelector<HTMLInputElement>('input[placeholder="Search plants"]')!;
    expect(reopened.value).toBe("");
    expect(container.textContent).toContain("Rose");
    expect(document.activeElement).toBe(reopened);
  });
});
