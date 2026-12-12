import { normalizeApiError } from '~/lib/api/normalize-api-error';
import { createSignal, createEffect, untrack, Show } from 'solid-js';
import { useAction } from '@solidjs/router';
import { FileUpload } from '~/components/ui/FileUpload';
import { deleteMediaAction, uploadMediaAction } from '~/lib/media/media.actions';
import { DOCUMENT_UPLOAD_TYPES, effectiveMediaLimitMB, validateMediaFile } from '~/lib/media/media-contract';
import { prepareImageForUpload } from '~/lib/media/prepare-image-for-upload';
import { toaster } from '~/components/ui/Toast';

export interface DocumentUploaderProps {
    label: string;
    description?: string;
    accept: string;
    maxSizeMB?: number;
    uploadedMediaId?: string | null;
    previewUrl?: string | null;
    onMediaChange: (mediaId: string | undefined) => void;
    onFileDelete?: (mediaId: string) => Promise<void>;
    disabled?: boolean;
    isLoading?: boolean;
    required?: boolean;
    onBusyChange?: (busy: boolean) => void;
}

export function DocumentUploader(props: DocumentUploaderProps) {
    const uploadTrigger = useAction(uploadMediaAction);
    const deleteTrigger = useAction(deleteMediaAction);
    const [previewUrl, setPreviewUrl] = createSignal<string | null>(untrack(() => props.previewUrl ?? null));
    const [fileName, setFileName] = createSignal<string | null>(null);
    const [fileType, setFileType] = createSignal<string | null>(null);
    const [fileSize, setFileSize] = createSignal<number | null>(null);
    const [isUploading, setIsUploading] = createSignal(false);

    createEffect(() => props.previewUrl, (url) => {
        if ((url ?? null) !== previewUrl()) {
            setPreviewUrl(url ?? null);
            setFileName(null);
            setFileType(null);
            setFileSize(null);
        }
    });

    let localUploadId: string | undefined;
    const setBusy = (busy: boolean) => { setIsUploading(busy); props.onBusyChange?.(busy); };
    const handleFileSelect = async (file: File) => {
        if (isUploading() || props.disabled || props.isLoading) return;
        const maxSizeMB = effectiveMediaLimitMB(props.maxSizeMB);
        setBusy(true);

        try {
            if (!DOCUMENT_UPLOAD_TYPES.some(type => type === file.type)) throw new Error("Unsupported document type");
            const uploadFile = file.type.startsWith('image/')
                ? await prepareImageForUpload(file, { maxSizeMB })
                : file;

            validateMediaFile(uploadFile, DOCUMENT_UPLOAD_TYPES, maxSizeMB);

            const formData = new FormData();
            formData.append("file", uploadFile);
            const result = await uploadTrigger(formData);
            if (!result || result.success === false) {
                throw new Error(result?.error?.message ?? 'Failed to upload document');
            }

            const replacedId = localUploadId;
            localUploadId = result.data.id;
            setPreviewUrl(result.data.url);
            setFileName(file.name);
            setFileType(uploadFile.type);
            setFileSize(uploadFile.size);

            props.onMediaChange(result.data.id);
            toaster.success('File uploaded successfully');
            if (replacedId && replacedId !== result.data.id) await deleteTrigger({ id: replacedId }).catch(() => undefined);
        } catch (error) {
            toaster.error(normalizeApiError(error, 'Failed to upload document').message || 'Failed to upload document');
        } finally {
            setBusy(false);
        }
    };

    const handleDelete = async () => {
        if (isUploading() || props.disabled || props.isLoading) return;
        const currentMediaId = props.uploadedMediaId;
        if (!currentMediaId) {
            setPreviewUrl(null);
            setFileName(null);
            setFileType(null);
            setFileSize(null);
            props.onMediaChange(undefined);
            return;
        }

        setBusy(true);

        try {
            if (props.onFileDelete) {
                await props.onFileDelete(currentMediaId);
            } else if (currentMediaId === localUploadId) {
                const result = await deleteTrigger({ id: currentMediaId });
                if (!result || result.success === false) {
                    throw new Error(result?.error?.message ?? 'Failed to delete document');
                }
            }

            setPreviewUrl(null);
            setFileName(null);
            setFileType(null);
            setFileSize(null);
            props.onMediaChange(undefined);
            localUploadId = undefined;
            toaster.success('File removed from form');
        } catch (error) {
            toaster.error(normalizeApiError(error, 'Failed to delete document').message || 'Failed to delete document');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div class="space-y-2">
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300">
                {props.label}
                <Show when={props.required}><span class="text-red-500 ml-1">*</span></Show>
            </label>
            
            <Show when={props.description}>
                <p class="text-xs text-gray-500 dark:text-gray-400">{props.description}</p>
            </Show>

            <FileUpload
                preview={previewUrl()}
                fileName={fileName()}
                fileType={fileType()}
                fileSize={fileSize()}
                isUploading={isUploading()}
                isDeleting={isUploading()}
                onFileSelect={handleFileSelect}
                onDelete={handleDelete}
                disabled={props.disabled || props.isLoading}
                label=""
                accept={props.accept}
                showPreview={true}
                maxSizeMB={effectiveMediaLimitMB(props.maxSizeMB)}
            />
        </div>
    );
}
