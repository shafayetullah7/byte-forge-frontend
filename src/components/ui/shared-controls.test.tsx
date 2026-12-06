import { render, screen } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { describe, expect, it } from "vitest";
import Button from "./Button";
import Badge from "./Badge";
import Card from "./Card";
import { Select } from "./Select";
import { FileUpload } from "./FileUpload";

describe("shared control reactive props", () => {
  it("updates button variants, sizes, classes and loading state", () => {
    const [variant, setVariant] = createSignal<"primary" | "outline">("primary");
    const [size, setSize] = createSignal<"sm" | "lg">("sm");
    const [extra, setExtra] = createSignal("initial-class");
    const [loading, setLoading] = createSignal(false);
    const [disabled, setDisabled] = createSignal(false);
    render(() => (
      <Button variant={variant()} size={size()} class={extra()} loading={loading()} disabled={disabled()}>Save</Button>
    ));
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveClass("bg-forest-600", "px-4", "initial-class");
    expect(button).toBeEnabled();
    setVariant("outline");
    setSize("lg");
    setExtra("updated-class");
    setLoading(true);
    expect(button).toHaveClass("bg-transparent", "px-8", "updated-class");
    expect(button).not.toHaveClass("initial-class", "bg-forest-600");
    expect(button).toBeDisabled();
    setDisabled(true);
    setLoading(false);
    expect(button).toBeDisabled();
    setDisabled(false);
    expect(button).toBeEnabled();
  });

  it("updates badge and card styling without remounting", () => {
    const [active, setActive] = createSignal(false);
    render(() => (
      <>
        <Badge variant={active() ? "sage" : "forest"} class={active() ? "selected" : "idle"}>Status</Badge>
        <Card variant={active() ? "bordered" : "default"} class={active() ? "selected" : "idle"}>Details</Card>
      </>
    ));
    const badge = screen.getByText("Status");
    const card = screen.getByText("Details");
    expect(badge).toHaveClass("bg-forest-100", "idle");
    expect(card).toHaveClass("border", "idle");
    setActive(true);
    expect(badge).toHaveClass("bg-sage-100", "selected");
    expect(card).toHaveClass("border-2", "selected");
    expect(badge).not.toHaveClass("idle");
    expect(card).not.toHaveClass("idle");
  });

  it("keeps select labels and error IDs aligned when props change", () => {
    const [label, setLabel] = createSignal("Category");
    const [id, setId] = createSignal<string>();
    render(() => <Select label={label()} id={id()} options={[]} error="Required" />);
    const select = screen.getByRole("combobox", { name: "Category" });
    expect(select).toHaveAttribute("id", "select-category");
    setLabel("Plant type");
    expect(screen.getByRole("combobox", { name: "Plant type" })).toBe(select);
    expect(select).toHaveAttribute("id", "select-plant-type");
    expect(screen.getByText("Required")).toHaveAttribute("id", "select-plant-type-error");
    setId("explicit-id");
    expect(select).toHaveAttribute("id", "explicit-id");
    expect(screen.getByText("Required")).toHaveAttribute("id", "explicit-id-error");
  });

  it("updates file input label association", () => {
    const [label, setLabel] = createSignal("Photo");
    render(() => <FileUpload label={label()} isUploading={false} onFileSelect={() => {}} />);
    const input = screen.getByLabelText("Photo");
    expect(input).toHaveAttribute("id", "file-upload-photo");
    setLabel("Plant photo");
    expect(screen.getByLabelText("Plant photo")).toBe(input);
    expect(input).toHaveAttribute("id", "file-upload-plant-photo");
  });
});
