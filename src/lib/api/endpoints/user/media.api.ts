import { fetcher } from "../../api-client";
import { parseMediaResponse, validateMediaFile, validateMediaId } from "~/lib/media/media-contract";
import type { MediaRecord, UploadMediaResponse } from "../../types/media.types";

/**
 * Media API endpoints
 * 
 * Refactored to use the functional fetcher with unwrapped responses.
 */
export const mediaApi = {
  /**
   * Upload a single file
   * @param file - The file to upload
   * @param folder - Optional folder name
   */
  upload: async (file: File, folder?: string): Promise<UploadMediaResponse> => {
    validateMediaFile(file);
    const formData = new FormData();
    formData.append("file", file);
    if (folder) {
      formData.append("folder", folder);
    }

    const response = await fetcher<unknown>("/api/v1/media/upload", {
      method: "POST",
      body: formData,
    });
    return parseMediaResponse(response);
  },

  /**
   * Get all user media
   */
  getAll: async (): Promise<MediaRecord[]> => {
    return fetcher<MediaRecord[]>("/api/v1/media");
  },

  /**
   * Delete a media file by ID
   */
  delete: async (id: string): Promise<void> => {
    return fetcher(`/api/v1/media/${validateMediaId(id)}`, {
      method: "DELETE",
      responseType: "void",
    });
  },
};
