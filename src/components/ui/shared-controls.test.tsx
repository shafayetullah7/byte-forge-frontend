import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it } from "vitest";
import Button from "./Button";
import Input from "./Input";
import Textarea from "./Textarea";
import LinkButton from "./LinkButton";
import Badge from "./Badge";
import Card from "./Card";
import { Select } from "./Select";
import { FilterSelect } from "./FilterSelect";
import { FileUpload } from "./FileUpload";

describe("shared control reactive props", () => {
  it("updates the open filter menu when selection changes externally", async () => {
    const [value, setValue] = createSignal("all");
    const options = [{ value: "all", label: "All" }, { value: "active", label: "Active" }];
    render(() => <FilterSelect options={options} value={value()} onChange={setValue} />);
    await flush();
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    await flush();
    const allOption = screen.getAllByRole("button", { name: "All" })[1];
    const activeOption = screen.getByRole("button", { name: "Active" });
    expect(allOption).toHaveClass("bg-forest-50");
    expect(activeOption).not.toHaveClass("bg-forest-50");
    setValue("active");
    await flush();
    expect(allOption).not.toHaveClass("bg-forest-50");
    expect(activeOption).toHaveClass("bg-forest-50");
    expect(screen.getAllByRole("button", { name: "Active" })).toContain(activeOption);
  });

  it("forwards changing native field attributes without leaking custom props", async () => {
    const [disabled, setDisabled] = createSignal(false);
    const [name, setName] = createSignal("initial");
    const [value, setValue] = createSignal("first");
    render(() => (
      <>
        <Input label="Input field" name={name()} value={value()} disabled={disabled()} size="sm" />
        <Textarea label="Text area" name={name()} value={value()} disabled={disabled()} size="md" />
      </>
    ));
    await flush();
    const input = screen.getByRole("textbox", { name: "Input field" });
    const textarea = screen.getByRole("textbox", { name: "Text area" });
    for (const field of [input, textarea]) {
      expect(field).toHaveAttribute("name", "initial");
      expect(field).not.toHaveAttribute("size");
      expect(field).toHaveValue("first");
      expect(field).toBeEnabled();
    }
    setName("updated");
    setValue("second");
    setDisabled(true);
    await flush();
    for (const field of [input, textarea]) {
      expect(field).toHaveAttribute("name", "updated");
      expect(field).toHaveValue("second");
      expect(field).toBeDisabled();
    }
  });

  it("forwards changing link attributes and variant classes", async () => {
    const [href, setHref] = createSignal("/initial");
    const [variant, setVariant] = createSignal<"primary" | "outline">("primary");
    render(() => <LinkButton href={href()} variant={variant()}>Continue</LinkButton>);
    await flush();
    const link = screen.getByRole("link", { name: "Continue" });
    expect(link).toHaveAttribute("href", "/initial");
    expect(link).toHaveClass("bg-forest-600");
    setHref("/updated");
    setVariant("outline");
    await flush();
    expect(link).toHaveAttribute("href", "/updated");
    expect(link).toHaveClass("bg-transparent");
    expect(screen.getByRole("link", { name: "Continue" })).toBe(link);
  });

  it("updates button variants, sizes, classes and loading state", async () => {
    const [variant, setVariant] = createSignal<"primary" | "outline">("primary");
    const [size, setSize] = createSignal<"sm" | "lg">("sm");
    const [extra, setExtra] = createSignal("initial-class");
    const [loading, setLoading] = createSignal(false);
    const [disabled, setDisabled] = createSignal(false);
    render(() => (
      <Button variant={variant()} size={size()} class={extra()} loading={loading()} disabled={disabled()}>Save</Button>
    ));
    await flush();
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveClass("bg-forest-600", "px-4", "initial-class");
    expect(button).toBeEnabled();
    setVariant("outline");
    await flush();
    setSize("lg");
    await flush();
    setExtra("updated-class");
    await flush();
    setLoading(true);
    await flush();
    expect(button).toHaveClass("bg-transparent", "px-8", "updated-class");
    expect(button).not.toHaveClass("initial-class", "bg-forest-600");
    expect(button).toBeDisabled();
    setDisabled(true);
    await flush();
    setLoading(false);
    await flush();
    expect(button).toBeDisabled();
    setDisabled(false);
    await flush();
    expect(button).toBeEnabled();
  });

  it("updates badge and card styling without remounting", async () => {
    const [active, setActive] = createSignal(false);
    render(() => (
      <>
        <Badge variant={active() ? "sage" : "forest"} class={active() ? "selected" : "idle"}>Status</Badge>
        <Card variant={active() ? "bordered" : "default"} class={active() ? "selected" : "idle"}>Details</Card>
      </>
    ));
    await flush();
    const badge = screen.getByText("Status");
    const card = screen.getByText("Details");
    expect(badge).toHaveClass("bg-forest-100", "idle");
    expect(card).toHaveClass("border", "idle");
    setActive(true);
    await flush();
    expect(badge).toHaveClass("bg-sage-100", "selected");
    expect(card).toHaveClass("border-2", "selected");
    expect(badge).not.toHaveClass("idle");
    expect(card).not.toHaveClass("idle");
  });

  it("keeps select labels and error IDs aligned when props change", async () => {
    const [label, setLabel] = createSignal("Category");
    const [id, setId] = createSignal<string>();
    render(() => <Select label={label()} id={id()} options={[]} error="Required" />);
    await flush();
    const select = screen.getByRole("combobox", { name: "Category" });
    const generatedId = select.id;
    expect(generatedId).not.toBe("");
    expect(select).toHaveAttribute("aria-describedby", `${generatedId}-error`);
    setLabel("Plant type");
    await flush();
    expect(screen.getByRole("combobox", { name: "Plant type" })).toBe(select);
    expect(select).toHaveAttribute("id", generatedId);
    expect(screen.getByText("Required")).toHaveAttribute("id", `${generatedId}-error`);
    setId("explicit-id");
    await flush();
    expect(select).toHaveAttribute("id", "explicit-id");
    expect(screen.getByText("Required")).toHaveAttribute("id", "explicit-id-error");
    expect(select).toHaveAttribute("aria-describedby", "explicit-id-error");
  });

  it("renders file metadata without a missing image source and updates the preview", async () => {
    const [preview, setPreview] = createSignal<string | null>(null);
    render(() => <FileUpload preview={preview()} fileName="plant.png" fileType="image/png" isUploading={false} onFileSelect={() => {}} />);
    await flush();
    expect(screen.getByText("plant.png")).toBeInTheDocument();
    expect(screen.queryByAltText("Preview")).not.toBeInTheDocument();
    setPreview("https://example.test/plant.png");
    await flush();
    expect(screen.getByAltText("Preview")).toHaveAttribute("src", "https://example.test/plant.png");
    setPreview(null);
    await flush();
    expect(screen.queryByAltText("Preview")).not.toBeInTheDocument();
    expect(screen.getByText("plant.png")).toBeInTheDocument();
  });

  it("updates file input label association", async () => {
    const [label, setLabel] = createSignal("Photo");
    render(() => <FileUpload label={label()} isUploading={false} onFileSelect={() => {}} />);
    await flush();
    const input = screen.getByLabelText("Photo");
    expect(input).toHaveAttribute("id", "file-upload-photo");
    setLabel("Plant photo");
    await flush();
    expect(screen.getByLabelText("Plant photo")).toBe(input);
    expect(input).toHaveAttribute("id", "file-upload-plant-photo");
  });
});
