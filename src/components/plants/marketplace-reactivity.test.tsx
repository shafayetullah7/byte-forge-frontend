import { render, screen, fireEvent } from "@solidjs/testing-library";
import { createSignal, untrack } from "solid-js";
import { describe, expect, it } from "vitest";
import { StarRatingIcon } from "~/components/icons/StarRatingIcon";
import { Pagination } from "~/components/plants/pagination";
import CheckoutStepIndicator from "~/routes/(app)/checkout/components/CheckoutStepIndicator";

describe("marketplace and checkout reactive presentation", () => {
  it("updates star rating size and fill", () => {
    const [size, setSize] = createSignal("w-4 h-4");
    const [rating, setRating] = createSignal(2);
    const { container } = render(() => <StarRatingIcon size={size()} rating={rating()} />);
    expect(container.querySelectorAll("svg.text-amber-400")).toHaveLength(2);
    setSize("w-6 h-6");
    setRating(4);
    expect(container.querySelectorAll("svg.w-6")).toHaveLength(5);
    expect(container.querySelectorAll("svg.text-amber-400")).toHaveLength(4);
  });

  it("uses the current page limit when navigating", () => {
    const [page, setPage] = createSignal(2);
    const [total, setTotal] = createSignal(5);
    render(() => <Pagination currentPage={page} totalPages={total} setCurrentPage={setPage} />);
    const next = screen.getByRole("button", { name: "public.plants.pagination.nextPage" });
    setTotal(3);
    fireEvent.click(next);
    expect(untrack(page)).toBe(3);
    expect(next).toBeDisabled();
    setTotal(4);
    fireEvent.click(next);
    expect(untrack(page)).toBe(4);
  });

  it("updates checkout progress without remounting", () => {
    const [step, setStep] = createSignal<"address" | "review" | "payment">("address");
    const { container } = render(() => <CheckoutStepIndicator currentStep={step()} />);
    const rows = container.querySelectorAll("li");
    expect(rows).toHaveLength(3);
    expect(rows[0].querySelector("span")).toHaveClass("text-forest-800");
    setStep("review");
    expect(rows[0].querySelector("span")).toHaveClass("text-forest-600");
    expect(rows[1].querySelector("span")).toHaveClass("text-forest-800");
    setStep("payment");
    expect(rows[1].querySelector("span")).toHaveClass("text-forest-600");
    expect(rows[2].querySelector("span")).toHaveClass("text-forest-800");
  });
});
