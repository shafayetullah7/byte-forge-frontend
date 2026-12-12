import { render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { Badge, Button, Card, Input, LinkButton, Select, Textarea } from "./index";

// Regression: these components built their attribute rest by destructuring
// props (`const { children: _c, ...rest } = props`). Destructuring reads every
// getter, so the children JSX ran an extra time, creating a detached copy that
// consumed hydration keys (the home page's Hero/SellerCTA icons missed hydration).
describe("UI primitives evaluate children once", () => {
  const cases = [
    ["Button", (child: () => Element) => <Button type="button" data-testid="host">{child()}</Button>],
    ["LinkButton", (child: () => Element) => <LinkButton href="/plants" data-testid="host">{child()}</LinkButton>],
    ["Badge", (child: () => Element) => <Badge data-testid="host">{child()}</Badge>],
    ["Card", (child: () => Element) => <Card data-testid="host">{child()}</Card>],
  ] as const;

  for (const [name, mount] of cases) {
    it(name, () => {
      let created = 0;
      const child = () => { created++; return <span class="probe">probe</span> as Element; };
      const { getByTestId } = render(() => mount(child));
      flush();
      expect(created).toBe(1);
      expect(getByTestId("host").querySelectorAll(".probe")).toHaveLength(1);
    });
  }

  it("still forwards attributes and drops component-only props", () => {
    const { getByTestId } = render(() => (
      <LinkButton href="/shops" variant="outline" size="lg" class="extra" data-testid="host" aria-label="Shops">x</LinkButton>
    ));
    const a = getByTestId("host");
    expect(a.getAttribute("href")).toBe("/shops");
    expect(a.getAttribute("aria-label")).toBe("Shops");
    expect(a.classList.contains("extra")).toBe(true);
    expect(a.hasAttribute("variant")).toBe(false);
    expect(a.hasAttribute("size")).toBe(false);
  });

  it("form controls forward native attributes but not their own props", () => {
    const { container } = render(() => (
      <>
        <Input label="Name" name="name" autocomplete="name" error="bad" />
        <Textarea label="Bio" name="bio" rows={3} />
        <Select label="Kind" name="kind" options={[{ value: "a", label: "A" }]} />
      </>
    ));
    const input = container.querySelector("input")!;
    const textarea = container.querySelector("textarea")!;
    const select = container.querySelector("select")!;
    expect(input.getAttribute("name")).toBe("name");
    expect(input.getAttribute("autocomplete")).toBe("name");
    expect(input.hasAttribute("label")).toBe(false);
    expect(input.hasAttribute("error")).toBe(false);
    expect(textarea.getAttribute("rows")).toBe("3");
    expect(textarea.hasAttribute("label")).toBe(false);
    expect(select.getAttribute("name")).toBe("kind");
    expect(select.hasAttribute("options")).toBe(false);
  });
});
