import { render, screen, fireEvent } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import ShopStatusCard from "./ShopStatusCard";
import { BilingualLocaleColumn } from "./forms/BilingualLocaleColumn";
import { SellerOrderCancelledBanner } from "~/routes/(protected)/app/seller/(seller-protected)/orders/[orderId]/components/SellerOrderCancelledBanner";
import { CurrencyInput } from "~/routes/(protected)/app/seller/(seller-protected)/shipping-rates/components/CurrencyInput";

describe("seller dashboard reactive presentation", () => {
  it("updates status background and badge when status changes", () => {
    const [active, setActive] = createSignal(false);
    const { container } = render(() => <ShopStatusCard shopName="Nursery" bengaliName="" slug="nursery" status={active() ? "ACTIVE" : "DRAFT"} statusConfig={{color: active() ? "forest" : "default", label: active() ? "Active" : "Draft", description: ""}} />);
    expect(container.firstElementChild).toHaveClass("bg-gray-50");
    setActive(true);
    expect(container.firstElementChild).toHaveClass("bg-forest-50");
    expect(screen.getByText("Active").parentElement).toHaveClass("from-forest-500");
  });

  it("updates language badge when locale changes", () => {
    const [locale, setLocale] = createSignal<"en" | "bn">("en");
    render(() => <BilingualLocaleColumn locale={locale()} title="Title" subtitle="" isComplete={false}><span>Content</span></BilingualLocaleColumn>);
    expect(screen.getByText("EN")).toHaveClass("from-forest-500");
    setLocale("bn");
    expect(screen.getByText("বা")).toHaveClass("from-terracotta-500");
  });

  it("shows and removes cancellation banner after status changes", () => {
    const [status, setStatus] = createSignal("PENDING");
    render(() => <SellerOrderCancelledBanner status={status()} cancelledReason="Cancelled by customer" cancelledAt={null} />);
    expect(screen.queryByText("Cancelled by customer")).not.toBeInTheDocument();
    setStatus("CANCELLED");
    expect(screen.getByText("Cancelled by customer")).toBeInTheDocument();
    setStatus("EXPIRED");
    expect(screen.getByText("Cancelled by customer")).toBeInTheDocument();
    setStatus("PENDING");
    expect(screen.queryByText("Cancelled by customer")).not.toBeInTheDocument();
  });

  it("uses the latest currency input callback", () => {
    const first = vi.fn();
    const second = vi.fn();
    const [current, setCurrent] = createSignal(false);
    render(() => <CurrencyInput value="" onInput={current() ? second : first} />);
    const input = screen.getByRole("spinbutton");
    fireEvent.input(input, { target: { value: "10" } });
    expect(first).toHaveBeenCalledTimes(1);
    setCurrent(true);
    fireEvent.input(input, { target: { value: "20" } });
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledTimes(1);
  });
});
