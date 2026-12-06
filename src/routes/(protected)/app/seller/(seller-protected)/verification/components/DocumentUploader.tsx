import { createSignal, createEffect, on, untrack, Show } from 'solid-js';
import { useAction } from '@solidjs/router';
import { FileUpload } from '~/components/ui/FileUpload';
import { deleteMediaAction, uploadMediaAction } from '~/lib/media/media.actions';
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
}

export function DocumentUploader(props: DocumentUploaderProps) {
    const uploadTrigger = useAction(uploadMediaAction);
    const deleteTrigger = useAction(deleteMediaAction);
    const [previewUrl, setPreviewUrl] = createSignal<string | null>(untrack(() => props.previewUrl ?? null));
    const [fileName, setFileName] = createSignal<string | null>(null);
    const [fileType, setFileType] = createSignal<string | null>(null);
    const [fileSize, setFileSize] = createSignal<number | null>(null);
    const [isUploading, setIsUploading] = createSignal(false);

    createEffect(on(() => props.previewUrl, (url) => {
        if ((url ?? null) !== previewUrl()) {
            setPreviewUrl(url ?? null);
            setFileName(null);
            setFileType(null);
            setFileSize(null);
        }
    }, { defer: true }));

    const handleFileSelect = async (file: File) => {
        const maxSizeMB = props.maxSizeMB || 10;
        setIsUploading(true);

        try {
            const uploadFile = file.type.startsWith('image/')
                ? await prepareImageForUpload(file, { maxSizeMB })
                : file;

            const maxSizeBytes = maxSizeMB * 1024 * 1024;
            if (uploadFile.size > maxSizeBytes) {
                toaster.error(`File size must be less than ${maxSizeMB}MB`);
                return;
            }

            const formData = new FormData();
            formData.append("file", uploadFile);
            const result = await uploadTrigger(formData);
            if (!result || result.success === false) {
                throw new Error(result?.error?.message ?? 'Failed to upload document');
            }

            setPreviewUrl(result.data.url);
            setFileName(file.name);
            setFileType(file.type);
            setFileSize(file.size);

            props.onMediaChange(result.data.id);
            toaster.success('File uploaded successfully');
        } catch (error: any) {
            const err = error instanceof Error ? error : new Error(error.message || 'Failed to upload document');
            toaster.error(err.message);
            setPreviewUrl(null);
            setFileName(null);
            setFileType(null);
            setFileSize(null);
            props.onMediaChange(undefined);
        } finally {
            setIsUploading(false);
        }
    };

    const handleDelete = async () => {
        const currentMediaId = props.uploadedMediaId;
        if (!currentMediaId) {
            setPreviewUrl(null);
            setFileName(null);
            setFileType(null);
            setFileSize(null);
            props.onMediaChange(undefined);
            return;
        }

        setIsUploading(true);

        try {
            if (props.onFileDelete) {
                await props.onFileDelete(currentMediaId);
            } else {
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
            toaster.success('File deleted successfully');
        } catch (error: any) {
            const err = error instanceof Error ? error : new Error(error.message || 'Failed to delete document');
            toaster.error(err.message);
        } finally {
            setIsUploading(false);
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
                maxSizeMB={props.maxSizeMB}
            />
        </div>
    );
}
