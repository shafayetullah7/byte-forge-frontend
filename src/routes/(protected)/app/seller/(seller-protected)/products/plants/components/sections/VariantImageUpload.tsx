import { normalizeApiError } from "~/lib/api/normalize-api-error";
import { createSignal, For, Show } from "solid-js";
import { useAction } from "@solidjs/router";
import { IMAGE_UPLOAD_TYPES, validateMediaFile } from "~/lib/media/media-contract";
import { deleteMediaAction, uploadMediaAction } from "~/lib/media/media.actions";
import { prepareImageForUpload } from "~/lib/media/prepare-image-for-upload";
import { toaster } from "~/components/ui/Toast";
import type { Translator } from "~/i18n";
import type { PlantVariantForm as VariantStore } from "~/lib/types/plant-form";

export function VariantImageUpload(props: {
  variantId: string;
  mediaIds: string[];
  mediaUrls: string[];
  setVariants: (fn: (v: VariantStore[]) => VariantStore[]) => void;
  t: Translator;
}) {
  const [isUploading, setIsUploading] = createSignal(false);
  const uploadTrigger = useAction(uploadMediaAction);
  const deleteTrigger = useAction(deleteMediaAction);

  const handleUpload = async (file: File) => {
    if (isUploading() || props.mediaIds.length >= 10) return;
    const variantId = props.variantId;
    setIsUploading(true);
    try {
      if (!IMAGE_UPLOAD_TYPES.some(type => type === file.type)) throw new Error("Unsupported image type");
      const uploadFile = await prepareImageForUpload(file, { maxSizeMB: 3 });
      validateMediaFile(uploadFile, IMAGE_UPLOAD_TYPES);

      const formData = new FormData();
      formData.append("file", uploadFile);
      const result = await uploadTrigger(formData);
      if (!result || result.success === false) {
        throw new Error(result?.error?.message ?? props.t("seller.products.newPlant.imageUploadFailed"));
      }
      let attached = false;
      props.setVariants(v => v.map(item => {
        if (item.id !== variantId || item.mediaIds.length >= 10) return item;
        attached = true;
        return {
          ...item,
          mediaIds: [...item.mediaIds, result.data.id],
          mediaUrls: [...item.mediaUrls, result.data.url],
        };
      }));
      if (attached) toaster.success(props.t("seller.products.newPlant.imageUploaded"));
      else await deleteTrigger({ id: result.data.id }).catch(() => undefined);
    } catch (err) {
      toaster.error(normalizeApiError(err, props.t("seller.products.newPlant.imageUploadFailed")).message || props.t("seller.products.newPlant.imageUploadFailed"));
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = (idx: number) => {
    const variantId = props.variantId;
    props.setVariants(v => v.map(item => item.id === variantId ? {
      ...item,
      mediaIds: item.mediaIds.filter((_, j) => j !== idx),
      mediaUrls: item.mediaUrls.filter((_, j) => j !== idx)
    } : item));
  };

  return (
    <div>
      <div class="flex items-center justify-between mb-2">
        <p class="text-sm font-medium text-gray-700 dark:text-gray-300">
          {props.t("seller.products.newPlant.variantImagesLabel", props.mediaIds.length)}
        </p>
        <Show when={props.mediaIds.length >= 10}>
          <span class="text-xs text-amber-600 dark:text-amber-400">
            {props.t("seller.products.newPlant.imageLimitReached") || "Maximum 10 images reached"}
          </span>
        </Show>
      </div>
      <Show when={props.mediaIds.length > 0}>
        <div class="flex flex-wrap gap-2 mb-3">
          <For each={props.mediaUrls}>
            {(url, idx) => (
              <div class="relative w-20 h-20 rounded-lg overflow-hidden border-2 border-cream-200 dark:border-forest-700 group">
                <img src={url} alt={props.t("seller.products.newPlant.variantImageAlt", idx() + 1)} class="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => handleDelete(idx())}
                  class="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                >
                  ×
                </button>
              </div>
            )}
          </For>
        </div>
      </Show>
      <Show when={props.mediaIds.length < 10}>
        <div class="relative">
          <input
            type="file"
            accept={IMAGE_UPLOAD_TYPES.join(",")}
            disabled={isUploading()}
            onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              if (file) handleUpload(file);
              e.currentTarget.value = "";
            }}
            class="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          />
          <div class="flex items-center justify-center px-4 py-3 border-2 border-dashed border-cream-200 dark:border-forest-700 rounded-lg bg-white dark:bg-forest-900/30 hover:border-terracotta-500 dark:hover:border-terracotta-400 transition-colors">
            <p class="text-xs text-gray-500 dark:text-gray-400">
              {isUploading() ? props.t("seller.products.newPlant.imageUploading") : props.t("seller.products.newPlant.imageUploadPrompt")}
            </p>
          </div>
        </div>
      </Show>
    </div>
  );
}

