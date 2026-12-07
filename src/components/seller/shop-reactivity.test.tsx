import { render, screen, fireEvent, waitFor } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { VerificationStatusCard, type VerificationStatusCardProps } from "~/routes/(protected)/app/seller/(seller-protected)/verification/components/VerificationStatusCard";
import AddressCard from "./AddressCard";
import ContactInfoCard from "./ContactInfoCard";
import BilingualInfoCard from "./BilingualInfoCard";
import AddressEditModal from "./AddressEditModal";
import ContactEditModal from "./ContactEditModal";
import ShopInfoEditModal from "./ShopInfoEditModal";
import type { ShopAddress, ShopContact } from "~/lib/api/endpoints/seller/shop-detail.api";

function address(street: string): ShopAddress {
  return { postalCode: null, latitude: null, longitude: null, googleMapsLink: null, isVerified: false,
    translations: [{ locale: "en", country: "Bangladesh", division: "Dhaka", district: "Dhaka", street }] };
}
function contact(businessEmail: string): ShopContact {
  return { businessEmail, phone: null, alternativePhone: null, whatsapp: null, telegram: null, facebook: null, instagram: null, x: null };
}
const noop = () => {};
const save = async () => {};

describe("seller shop data reactivity", () => {
  it("updates verification document details and removes stale links", async () => {
    const [status, setStatus] = createSignal<VerificationStatusCardProps["status"]>("PENDING");
    const [document, setDocument] = createSignal<VerificationStatusCardProps["tradeLicenseDocument"]>(null);
    const { container } = render(() => <VerificationStatusCard status={status()} hasDocuments={Boolean(document())} tradeLicenseDocument={document()} />);
    await flush();
    expect(container.querySelector('a[href="https://example.test/license.pdf"]')).toBeNull();
    setDocument({ id: "license", url: "https://example.test/license.pdf", mimeType: "application/pdf", fileName: "License.pdf", size: 1024 });
    await flush();
    expect(screen.getByText("License.pdf")).toBeInTheDocument();
    expect(container.querySelector('a[href="https://example.test/license.pdf"]')).not.toBeNull();
    setDocument(null);
    await flush();
    expect(screen.queryByText("License.pdf")).not.toBeInTheDocument();
    expect(container.querySelector('a[href="https://example.test/license.pdf"]')).toBeNull();
    setStatus(null);
    await flush();
    expect(screen.queryByText("PENDING")).not.toBeInTheDocument();
  });


  it("updates address card when the server replaces an address", async () => {
    const [data, setData] = createSignal<ShopAddress | null>(null);
    render(() => <AddressCard address={data()} />);
    await flush();
    setData(address("Old street"));
    await flush();
    expect(screen.getByText("Old street")).toBeInTheDocument();
    setData(address("Updated street"));
    await flush();
    expect(screen.getByText("Updated street")).toBeInTheDocument();
    expect(screen.queryByText("Old street")).not.toBeInTheDocument();
    setData(null);
    await flush();
    expect(screen.queryByText("Updated street")).not.toBeInTheDocument();
  });

  it("updates contact link and empty state when contact changes", async () => {
    const [data, setData] = createSignal<ShopContact | null>(null);
    render(() => <ContactInfoCard contact={data()} />);
    await flush();
    setData(contact("old@example.test"));
    await flush();
    expect(screen.getByText("old@example.test").closest("a")).toHaveAttribute("href", "mailto:old@example.test");
    setData(contact("new@example.test"));
    await flush();
    expect(screen.getByText("new@example.test").closest("a")).toHaveAttribute("href", "mailto:new@example.test");
    expect(screen.queryByText("old@example.test")).not.toBeInTheDocument();
    setData(null);
    await flush();
    expect(screen.queryByText("new@example.test")).not.toBeInTheDocument();
  });

  it("updates bilingual content presence", async () => {
    const [name, setName] = createSignal<string | null>(null);
    render(() => <BilingualInfoCard enData={{ name: name(), description: null, businessHours: null }} bnData={{ name: null, description: null, businessHours: null }} />);
    await flush();
    setName("New nursery");
    await flush();
    expect(screen.getByText("New nursery")).toBeInTheDocument();
    setName(null);
    await flush();
    expect(screen.queryByText("New nursery")).not.toBeInTheDocument();
  });

  it("reopens address with latest persisted data without overwriting an active draft", async () => {
    const [open, setOpen] = createSignal(false);
    const [data, setData] = createSignal(address("Original street"));
    render(() => <AddressEditModal isOpen={open()} address={data()} onClose={noop} onSave={save} />);
    await flush();
    setData(address("Latest street"));
    await flush();
    setOpen(true);
    await flush();
    const input = screen.getByPlaceholderText("House 123, Road 45, Dhanmondi");
    expect(input).toHaveValue("Latest street");
    fireEvent.input(input, { target: { value: "Unsaved street" } });
    await flush();
    setData(address("Refreshed street"));
    await flush();
    expect(input).toHaveValue("Unsaved street");
    setOpen(false);
    await flush();
    setOpen(true);
    await flush();
    expect(screen.getByPlaceholderText("House 123, Road 45, Dhanmondi")).toHaveValue("Refreshed street");
  });

  it("reopens contact with latest persisted data without overwriting an active draft", async () => {
    const [open, setOpen] = createSignal(false);
    const [data, setData] = createSignal(contact("original@example.test"));
    render(() => <ContactEditModal isOpen={open()} contact={data()} onClose={noop} onSave={save} />);
    await flush();
    setData(contact("latest@example.test"));
    await flush();
    setOpen(true);
    await flush();
    const input = screen.getByPlaceholderText("shop@example.com");
    expect(input).toHaveValue("latest@example.test");
    fireEvent.input(input, { target: { value: "draft@example.test" } });
    await flush();
    setData(contact("refreshed@example.test"));
    await flush();
    expect(input).toHaveValue("draft@example.test");
    setOpen(false);
    await flush();
    setOpen(true);
    await flush();
    expect(screen.getByPlaceholderText("shop@example.com")).toHaveValue("refreshed@example.test");
  });
});

describe("seller modal native form contracts", () => {
  function field(name: string) {
    const element = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${name}"]`);
    if (!element) throw new Error("Missing field: " + name);
    return element;
  }

  function submit(name: string) {
    const form = field(name).closest("form");
    if (!form) throw new Error("Missing form");
    fireEvent.submit(form);
  }

  it("rejects invalid contact data and submits cleaned optional values after correction", async () => {
    const onSave = vi.fn(async () => {});
    render(() => <ContactEditModal isOpen contact={null} onClose={noop} onSave={onSave} />);
    await flush();
    fireEvent.input(field("phone"), { target: { value: "123" } });
    await flush();
    submit("phone");
    await flush();
    expect(onSave).not.toHaveBeenCalled();
    expect(field("phone")).toHaveAttribute("aria-invalid", "true");
    fireEvent.input(field("phone"), { target: { value: "+8801712345678" } });
    await flush();
    fireEvent.input(field("telegram"), { target: { value: "  @garden  " } });
    await flush();
    expect(field("phone")).toHaveAttribute("aria-invalid", "false");
    submit("phone");
    await flush();
    await waitFor(() => expect(onSave).toHaveBeenCalledWith({ phone: "+8801712345678", telegram: "@garden" }));
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it("blocks duplicate contact submissions and retains the draft after rejection", async () => {
    let rejectSave: (reason: Error) => void = () => {};
    const onSave = vi.fn(() => new Promise<void>((_, reject) => { rejectSave = reject; }));
    const onClose = vi.fn();
    render(() => <ContactEditModal isOpen contact={null} onClose={onClose} onSave={onSave} />);
    await flush();
    fireEvent.input(field("telegram"), { target: { value: "@draft" } });
    await flush();
    submit("telegram");
    submit("telegram");
    await flush();
    expect(onSave).toHaveBeenCalledTimes(1);
    rejectSave(new Error("save failed"));
    await flush();
    await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());
    expect(field("telegram")).toHaveValue("@draft");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("validates both shop names and submits the existing bilingual payload", async () => {
    const onSave = vi.fn(async () => {});
    render(() => <ShopInfoEditModal isOpen shop={null} onClose={noop} onSave={onSave} />);
    await flush();
    submit("nameEn");
    await flush();
    expect(onSave).not.toHaveBeenCalled();
    expect(field("nameEn")).toHaveAttribute("aria-invalid", "true");
    expect(field("nameBn")).toHaveAttribute("aria-invalid", "true");
    fireEvent.input(field("nameEn"), { target: { value: "  Garden  " } });
    await flush();
    fireEvent.input(field("nameBn"), { target: { value: "Nursery BN" } });
    await flush();
    fireEvent.input(field("descriptionEn"), { target: { value: "  Plants for every home  " } });
    await flush();
    expect(field("nameEn")).toHaveAttribute("aria-invalid", "false");
    expect(field("nameBn")).toHaveAttribute("aria-invalid", "false");
    submit("nameEn");
    await flush();
    await waitFor(() => expect(onSave).toHaveBeenCalledWith({
      translations: {
        en: { name: "Garden", description: "Plants for every home", businessHours: undefined },
        bn: { name: "Nursery BN", description: undefined, businessHours: undefined },
      },
    }));
  });

  it("resets shop draft and validation when reopened", async () => {
    const [open, setOpen] = createSignal(true);
    render(() => <ShopInfoEditModal isOpen={open()} shop={null} onClose={noop} onSave={save} />);
    await flush();
    fireEvent.input(field("nameEn"), { target: { value: "Draft" } });
    await flush();
    submit("nameEn");
    await flush();
    expect(field("nameBn")).toHaveAttribute("aria-invalid", "true");
    setOpen(false);
    await flush();
    setOpen(true);
    await flush();
    expect(field("nameEn")).toHaveValue("");
    expect(field("nameBn")).toHaveAttribute("aria-invalid", "false");
  });
});
