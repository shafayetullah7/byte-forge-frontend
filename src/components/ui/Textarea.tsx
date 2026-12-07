import type { JSX } from "@solidjs/web";
import { Show, createUniqueId, createMemo } from "solid-js";
import {
  fieldControlClass,
  fieldCounterIdle,
  fieldCounterWarn,
  fieldError,
  fieldLabelClass,
  fieldRequiredMark,
  type FieldSize,
} from "./field-styles";

export interface TextareaProps extends JSX.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  size?: FieldSize;
  maxLength?: number;
  minLength?: number;
}

export default function Textarea(props: TextareaProps) {
  const local = props;
  const others = () => {
    const { label, error, class: _class, required, maxLength, minLength, maxlength, minlength, size, id, onInput, ...attributes } = props;
    return attributes;
  };

  const generatedId = createUniqueId();
  const textareaId = () => local.id ?? generatedId;
  const maxLength = () => local.maxLength ?? local.maxlength;
  const minLength = () => local.minLength ?? local.minlength;
  const size = () => local.size ?? "md";

  const charCount = createMemo(() => {
    const val = props.value ?? "";
    return maxLength() ? `${String(val).length}/${maxLength()}` : "";
  });

  const isNearLimit = createMemo(() => {
    const val = props.value ?? "";
    return maxLength() ? (Number(maxLength()) - String(val).length) <= 10 : false;
  });

  const hasCounter = createMemo(() => !!maxLength());

  const textareaClass = () => [
    fieldControlClass({ size: size(), error: !!local.error }),
    "resize-none",
    hasCounter() && "pr-20",
    local.class,
  ];

  const handleInput = (e: InputEvent) => {
    const target = e.target as HTMLTextAreaElement;
    if (maxLength()) {
      const max = Number(maxLength());
      if (target.value.length > max) {
        target.value = target.value.slice(0, max);
      }
    }
  };

  const onInputHandler = (e: Event) => {
    handleInput(e as InputEvent);
    const handler = props.onInput;
    if (typeof handler === "function") {
      handler(e as InputEvent & { currentTarget: HTMLTextAreaElement; target: HTMLTextAreaElement });
    }
  };

  const errorId = () => `${textareaId()}-error`;

  return (
    <div class="w-full">
      <Show when={local.label}>
        <label for={textareaId()} class={fieldLabelClass(size())}>
          {local.label}
          <Show when={local.required}>
            <span class={fieldRequiredMark}>*</span>
          </Show>
        </label>
      </Show>
      <div class="relative">
        <textarea
          id={textareaId()}
          class={textareaClass()}
          {...others()}
          required={local.required}
          maxlength={maxLength()}
          minlength={minLength()}
          onInput={onInputHandler}
          aria-invalid={local.error ? "true" : (local["aria-invalid"] ?? "false")}
          aria-describedby={local.error ? [local["aria-describedby"], errorId()].filter(Boolean).join(" ") : local["aria-describedby"]}
        />
        <Show when={hasCounter()}>
          <span
            class={`absolute right-3 bottom-2.5 text-xs select-none pointer-events-none ${
              isNearLimit() ? fieldCounterWarn : fieldCounterIdle
            }`}
          >
            {charCount()}
          </span>
        </Show>
      </div>
      <Show when={local.error}>
        <p id={errorId()} class={fieldError} role="alert">
          {local.error}
        </p>
      </Show>
    </div>
  );
}
