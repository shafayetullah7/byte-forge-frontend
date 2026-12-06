import { createEffect, createMemo, type Accessor } from "solid-js";
import { CategoryTreeSelect } from "~/components/ui/CategoryTreeSelect";
import { TagGroupSelector, type KnownTagOption } from "~/components/ui/TagGroupSelector";
import type { CategoryTree } from "~/lib/api/endpoints/public/categories.api";
import type { TagGroup } from "~/lib/api/endpoints/public/tags.api";

export function CategoryTagsFields(props: {
  categoryId: string;
  onCategoryIdChange: (v: string) => void;
  tagIds: Accessor<string[]>;
  onTagToggle: (tagId: string) => void;
  errors: Record<string, string>;
  categoryTree: Accessor<CategoryTree[] | undefined>;
  tags: Accessor<TagGroup[] | undefined>;
  knownTags?: Accessor<KnownTagOption[]>;
  t: (key: string) => string;
  onWarningChange: (hasWarning: boolean, missingFields: string[]) => void;
}) {
  const tagGroups = createMemo(() => {
    const data = props.tags();
    if (!data) return [];
    return data.map((group) => ({
      id: group.id,
      slug: group.slug,
      name: group.name,
      description: group.description,
      tags: group.tags.map((tag) => ({
        id: tag.id,
        slug: tag.slug,
        name: tag.name,
      })),
    }));
  });

  createEffect(() => {
    const missing: string[] = [];
    if (!props.categoryId.trim()) missing.push(props.t("seller.products.newPlant.categoryRequired"));
    return missing;
  }, (missing) => {
    props.onWarningChange(missing.length > 0, missing);
  });

  return (
    <div class="space-y-6">
      {/* Description */}
      <div class="bg-cream-50 dark:bg-forest-800/50 rounded-lg p-4 border border-cream-200 dark:border-forest-700">
        <p class="text-sm text-gray-600 dark:text-gray-400">
          {props.t("seller.products.newPlant.categoryTagsDescription")}
        </p>
      </div>

      {/* Category Tree Selector */}
      <div>
        <CategoryTreeSelect
          label={props.t("seller.products.newPlant.categoryLabel")}
          categories={props.categoryTree() ?? []}
          isLoading={props.categoryTree() === undefined}
          value={props.categoryId}
          onChange={props.onCategoryIdChange}
          placeholder={props.t("seller.products.newPlant.categoryPlaceholder")}
          error={props.errors["categoryId"]}
          required
        />
        <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
          {props.t("seller.products.newPlant.categoryHint")}
        </p>
      </div>

      {/* Tags - Compact Group Selector */}
      <div>
        <p class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          {props.t("seller.products.newPlant.tagsLabel")}
          <span class="text-gray-400 dark:text-gray-500 ml-1">({props.t("common.optional")})</span>
        </p>
        <TagGroupSelector
          selectedTags={props.tagIds}
          onToggle={props.onTagToggle}
          groups={tagGroups}
          knownTags={props.knownTags}
          isLoading={props.tags() === undefined}
        />
        <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
          {props.t("seller.products.newPlant.tagsHint")}
        </p>
      </div>
    </div>
  );
}
