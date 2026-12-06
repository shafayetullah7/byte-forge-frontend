import { render, screen, fireEvent } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { describe, expect, it } from "vitest";
import AddressCard from "./AddressCard";
import ContactInfoCard from "./ContactInfoCard";
import BilingualInfoCard from "./BilingualInfoCard";
import AddressEditModal from "./AddressEditModal";
import ContactEditModal from "./ContactEditModal";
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
  it("updates address card when the server replaces an address", () => {
    const [data, setData] = createSignal<ShopAddress | null>(null);
    render(() => <AddressCard address={data()} />);
    setData(address("Old street"));
    expect(screen.getByText("Old street")).toBeInTheDocument();
    setData(address("Updated street"));
    expect(screen.getByText("Updated street")).toBeInTheDocument();
    expect(screen.queryByText("Old street")).not.toBeInTheDocument();
    setData(null);
    expect(screen.queryByText("Updated street")).not.toBeInTheDocument();
  });

  it("updates contact link and empty state when contact changes", () => {
    const [data, setData] = createSignal<ShopContact | null>(null);
    render(() => <ContactInfoCard contact={data()} />);
    setData(contact("old@example.test"));
    expect(screen.getByText("old@example.test").closest("a")).toHaveAttribute("href", "mailto:old@example.test");
    setData(contact("new@example.test"));
    expect(screen.getByText("new@example.test").closest("a")).toHaveAttribute("href", "mailto:new@example.test");
    expect(screen.queryByText("old@example.test")).not.toBeInTheDocument();
    setData(null);
    expect(screen.queryByText("new@example.test")).not.toBeInTheDocument();
  });

  it("updates bilingual content presence", () => {
    const [name, setName] = createSignal<string | null>(null);
    render(() => <BilingualInfoCard enData={{ name: name(), description: null, businessHours: null }} bnData={{ name: null, description: null, businessHours: null }} />);
    setName("New nursery");
    expect(screen.getByText("New nursery")).toBeInTheDocument();
    setName(null);
    expect(screen.queryByText("New nursery")).not.toBeInTheDocument();
  });

  it("reopens address with latest persisted data without overwriting an active draft", () => {
    const [open, setOpen] = createSignal(false);
    const [data, setData] = createSignal(address("Original street"));
    render(() => <AddressEditModal isOpen={open()} address={data()} onClose={noop} onSave={save} />);
    setData(address("Latest street"));
    setOpen(true);
    const input = screen.getByPlaceholderText("House 123, Road 45, Dhanmondi");
    expect(input).toHaveValue("Latest street");
    fireEvent.input(input, { target: { value: "Unsaved street" } });
    setData(address("Refreshed street"));
    expect(input).toHaveValue("Unsaved street");
    setOpen(false);
    setOpen(true);
    expect(screen.getByPlaceholderText("House 123, Road 45, Dhanmondi")).toHaveValue("Refreshed street");
  });

  it("reopens contact with latest persisted data without overwriting an active draft", () => {
    const [open, setOpen] = createSignal(false);
    const [data, setData] = createSignal(contact("original@example.test"));
    render(() => <ContactEditModal isOpen={open()} contact={data()} onClose={noop} onSave={save} />);
    setData(contact("latest@example.test"));
    setOpen(true);
    const input = screen.getByPlaceholderText("shop@example.com");
    expect(input).toHaveValue("latest@example.test");
    fireEvent.input(input, { target: { value: "draft@example.test" } });
    setData(contact("refreshed@example.test"));
    expect(input).toHaveValue("draft@example.test");
    setOpen(false);
    setOpen(true);
    expect(screen.getByPlaceholderText("shop@example.com")).toHaveValue("refreshed@example.test");
  });
});
