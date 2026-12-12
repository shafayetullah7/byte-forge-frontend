import type { CategoryTree } from "~/lib/api/endpoints/public/categories.api";
import type { TagGroup } from "~/lib/api/endpoints/public/tags.api";

export type CategoryOption = Pick<CategoryTree, "id" | "slug" | "name" | "parentId" | "childrenCount">;
export type TagGroupOption = Pick<TagGroup, "id" | "slug" | "name"> & {
  description?: string | null;
  tags: Pick<TagGroup["tags"][number], "id" | "slug" | "name">[];
};

/** Preserve the API's depth-first order without mutating the source tree. */
export function flattenCategoryTree(nodes: readonly CategoryTree[] | undefined | null): (CategoryOption & { level: number })[] {
  const result: (CategoryOption & { level: number })[] = [];
  function visit(categories: readonly CategoryTree[], level: number) {
    for (const { id, slug, name, parentId, childrenCount, children } of categories) {
      result.push({ id, slug, name, parentId, childrenCount, level });
      if (children?.length) visit(children, level + 1);
    }
  }
  if (nodes) visit(nodes, 0);
  return result;
}

export function toCategoryOptions(nodes: readonly CategoryTree[] | undefined | null): CategoryOption[] {
  return flattenCategoryTree(nodes).map(({ id, slug, name, parentId, childrenCount }) => ({
    id, slug, name, parentId, childrenCount,
  }));
}

export function flattenTagGroups(groups: readonly TagGroupOption[] | undefined | null) {
  return (groups ?? []).flatMap(group => group.tags.map(tag => ({
    id: tag.id,
    name: tag.name,
    groupId: group.id,
    groupName: group.name,
  })));
}

export function resolveSelectedTags(groups: readonly TagGroupOption[] | undefined | null, ids: readonly string[]) {
  if (!ids.length) return [];
  const selected = new Set(ids);
  return flattenTagGroups(groups).filter(tag => selected.has(tag.id)).map(({ id, name }) => ({ id, name }));
}

export function buildTagNameLookup(groups: readonly TagGroupOption[] | undefined | null): Record<string, string> {
  const names: Record<string, string> = {};
  for (const tag of flattenTagGroups(groups)) names[tag.id] = tag.name;
  return names;
}

/** Build a tree from flat category records, treating missing parents as roots. */
export function buildCategoryTree(flat: readonly CategoryTree[]): CategoryTree[] {
  const map = new Map<string, CategoryTree>();
  const roots: CategoryTree[] = [];
  for (const item of flat) map.set(item.id, { ...item, children: [] });
  for (const item of flat) {
    const node = map.get(item.id);
    if (!node) continue;
    const parent = item.parentId ? map.get(item.parentId) : undefined;
    if (parent) {
      if (!parent.children) parent.children = [];
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

/** Resolve a category name without assuming a loaded reference tree. */
export function resolveCategoryName(nodes: readonly CategoryTree[] | undefined | null, id: string): string {
  if (!id || !nodes) return "";
  for (const category of nodes) {
    if (category.id === id) return category.name;
    const found = resolveCategoryName(category.children, id);
    if (found) return found;
  }
  return "";
}
