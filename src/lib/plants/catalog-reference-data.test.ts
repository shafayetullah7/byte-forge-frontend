import { describe, expect, it } from "vitest";
import type { CategoryTree } from "~/lib/api/endpoints/public/categories.api";
import { buildCategoryTree, resolveCategoryName, flattenCategoryTree, toCategoryOptions, flattenTagGroups, resolveSelectedTags, buildTagNameLookup, type TagGroupOption } from "./catalog-reference-data";

const leaf: CategoryTree = { id: "leaf", name: "Ferns", slug: "ferns", parentId: "root", childrenCount: 0, children: null };
const root: CategoryTree = { id: "root", name: "Plants", slug: "plants", parentId: null, childrenCount: 1, children: [leaf] };
const groups: TagGroupOption[] = [
  { id: "g1", slug: "light", name: "Light", tags: [{ id: "a", slug: "shade", name: "Shade" }] },
  { id: "g2", slug: "care", name: "Care", tags: [{ id: "b", slug: "easy", name: "Easy" }] },
];

describe("catalog reference data", () => {
  it("preserves depth-first category ordering and nesting levels", () => {
    expect(flattenCategoryTree([root]).map(({ id, level }) => ({ id, level }))).toEqual([
      { id: "root", level: 0 }, { id: "leaf", level: 1 },
    ]);
    expect(root.children).toEqual([leaf]);
    expect(toCategoryOptions([root])[1]).toEqual({ id: "leaf", slug: "ferns", name: "Ferns", parentId: "root", childrenCount: 0 });
  });
  it("handles missing category and tag data", () => {
    expect(flattenCategoryTree(undefined)).toEqual([]);
    expect(flattenTagGroups(undefined)).toEqual([]);
    expect(buildTagNameLookup(null)).toEqual({});
  });
  it("retains group metadata when flattening tags", () => {
    expect(flattenTagGroups(groups)).toEqual([
      { id: "a", name: "Shade", groupId: "g1", groupName: "Light" },
      { id: "b", name: "Easy", groupId: "g2", groupName: "Care" },
    ]);
  });
  it("resolves selected tags in API order and ignores unknown IDs", () => {
    expect(resolveSelectedTags(groups, ["b", "missing", "a", "a"])).toEqual([
      { id: "a", name: "Shade" }, { id: "b", name: "Easy" },
    ]);
    expect(resolveSelectedTags(groups, [])).toEqual([]);
    expect(buildTagNameLookup(groups)).toEqual({ a: "Shade", b: "Easy" });
  });
});

describe("nullable category data", () => {
  it("resolves nested names and handles missing trees and IDs", () => {
    expect(resolveCategoryName([root], "leaf")).toBe("Ferns");
    expect(resolveCategoryName([root], "unknown")).toBe("");
    expect(resolveCategoryName(undefined, "leaf")).toBe("");
    expect(resolveCategoryName([root], "")).toBe("");
  });

  it("rebuilds flat trees without mutating source records and retains orphan roots", () => {
    const parent = { ...root, children: [] };
    const orphan = { ...leaf, id: "orphan", parentId: "missing" };
    const tree = buildCategoryTree([parent, leaf, orphan]);
    expect(tree.map(node => node.id)).toEqual(["root", "orphan"]);
    expect(tree[0].children?.map(node => node.id)).toEqual(["leaf"]);
    expect(parent.children).toEqual([]);
    expect(leaf.children).toBeNull();
  });
});
