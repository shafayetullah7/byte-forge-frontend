import { render, screen, fireEvent } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import ShopStatusCard from "./ShopStatusCard";
import { BilingualLocaleColumn } from "./forms/BilingualLocaleColumn";
import { SellerOrderCancelledBanner } from "~/routes/(protected)/app/seller/(seller-protected)/orders/[orderId]/components/SellerOrderCancelledBanner";
import { CurrencyInput } from "~/routes/(protected)/app/seller/(seller-protected)/shipping-rates/components/CurrencyInput";

describe("seller dashboard reactive presentation", () => {
  it("updates status background and badge when status changes", async () => {
    const [active, setActive] = createSignal(false);
    const { container } = render(() => <ShopStatusCard shopName="Nursery" bengaliName="" slug="nursery" status={active() ? "ACTIVE" : "DRAFT"} statusConfig={{color: active() ? "forest" : "default", label: active() ? "Active" : "Draft", description: ""}} />);
    await flush();
    expect(container.firstElementChild).toHaveClass("bg-gray-50");
    setActive(true);
    await flush();
    expect(container.firstElementChild).toHaveClass("bg-forest-50");
    expect(screen.getByText("Active").parentElement).toHaveClass("from-forest-500");
  });

  it("updates language badge when locale changes", async () => {
    const [locale, setLocale] = createSignal<"en" | "bn">("en");
    render(() => <BilingualLocaleColumn locale={locale()} title="Title" subtitle="" isComplete={false}><span>Content</span></BilingualLocaleColumn>);
    await flush();
    expect(screen.getByText("EN")).toHaveClass("from-forest-500");
    setLocale("bn");
    await flush();
    expect(screen.getByText("বা")).toHaveClass("from-terracotta-500");
  });

  it("shows and removes cancellation banner after status changes", async () => {
    const [status, setStatus] = createSignal("PENDING");
    render(() => <SellerOrderCancelledBanner status={status()} cancelledReason="Cancelled by customer" cancelledAt={null} />);
    await flush();
    expect(screen.queryByText("Cancelled by customer")).not.toBeInTheDocument();
    setStatus("CANCELLED");
    await flush();
    expect(screen.getByText("Cancelled by customer")).toBeInTheDocument();
    setStatus("EXPIRED");
    await flush();
    expect(screen.getByText("Cancelled by customer")).toBeInTheDocument();
    setStatus("PENDING");
    await flush();
    expect(screen.queryByText("Cancelled by customer")).not.toBeInTheDocument();
  });

  it("uses the latest currency input callback", async () => {
    const first = vi.fn();
    const second = vi.fn();
    const [current, setCurrent] = createSignal(false);
    render(() => <CurrencyInput value="" onInput={current() ? second : first} />);
    await flush();
    const input = screen.getByRole("spinbutton");
    fireEvent.input(input, { target: { value: "10" } });
    await flush();
    expect(first).toHaveBeenCalledTimes(1);
    setCurrent(true);
    await flush();
    fireEvent.input(input, { target: { value: "20" } });
    await flush();
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledTimes(1);
  });
});
