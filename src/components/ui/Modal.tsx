import type { JSX } from "@solidjs/web";
import { Show, createEffect } from "solid-js";
import { Portal } from "@solidjs/web";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: JSX.Element;
  size?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl";
  labelledBy?: string;
  describedBy?: string;
}

export function Modal(props: ModalProps) {
  let modalContentRef: HTMLDivElement | undefined;
  let mouseDownTarget: EventTarget | null = null;

  const handleBackdropMouseDown = (e: MouseEvent) => {
    mouseDownTarget = e.target;
  };

  const handleBackdropClick = (e: MouseEvent) => {
    // Only close if mousedown and mouseup happened on the same backdrop element
    // This prevents closing when selecting text that extends to the backdrop
    if (mouseDownTarget === e.currentTarget && e.target === e.currentTarget) {
      props.onClose();
    }
    mouseDownTarget = null;
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      props.onClose();
    }
  };

  // Focus trap and keyboard handling
  createEffect(() => props.isOpen, (isOpen) => {
    if (!isOpen || typeof document === "undefined") return;
    const previousOverflow = document.body.style.overflow;
    {
      // Add keyboard listener
      document.addEventListener("keydown", handleKeyDown);
      
      // Focus first focusable element
      const focusTimer = setTimeout(() => {
        const firstFocusable = modalContentRef?.querySelector(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        ) as HTMLElement;
        firstFocusable?.focus();
      }, 0);

      // Prevent body scroll
      document.body.style.overflow = "hidden";
      return () => {
        clearTimeout(focusTimer);
        document.removeEventListener("keydown", handleKeyDown);
        document.body.style.overflow = previousOverflow;
      };
    }
  });

  const sizeClasses = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
    "3xl": "max-w-3xl",
  };

  return (
    <Show when={props.isOpen}>
      <Portal mount={document.body}>
        <div
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onMouseDown={handleBackdropMouseDown}
          onClick={handleBackdropClick}
          role="dialog"
          aria-modal="true"
          aria-labelledby={props.labelledBy || props.title ? "modal-title" : undefined}
          aria-describedby={props.describedBy}
        >
          <div
            ref={(element) => { modalContentRef = element; }}
            class={`relative w-full ${sizeClasses[props.size || "md"]} mx-4 bg-white dark:bg-forest-800 rounded-2xl shadow-2xl animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <Show when={props.title}>
              <div id="modal-title" class="flex items-center justify-between p-6 border-b border-gray-200 dark:border-forest-700 flex-shrink-0">
                <h2 class="text-xl font-semibold text-gray-900 dark:text-gray-100">
                  {props.title}
                </h2>
                <button
                  onClick={() => props.onClose()}
                  class="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-forest-700 transition-colors"
                  aria-label="Close modal"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              </div>
            </Show>

            {/* Close button (if no title) */}
            <Show when={!props.title}>
              <button
                onClick={() => props.onClose()}
                class="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-forest-700 transition-colors"
                aria-label="Close modal"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </Show>

            {/* Content */}
            <div class="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0">{props.children}</div>
          </div>
        </div>
      </Portal>
    </Show>
  );
}
