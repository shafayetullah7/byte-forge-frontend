import type { JSX } from "@solidjs/web";
import { Show, createUniqueId, createMemo, omit } from "solid-js";
import {
  fieldControlClass,
  fieldCounter,
  fieldCounterIdle,
  fieldCounterWarn,
  fieldError,
  fieldLabelClass,
  fieldRequiredMark,
  type FieldSize,
} from "./field-styles";

export interface InputProps extends Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: string;
  error?: string;
  size?: FieldSize;
  maxLength?: number;
  minLength?: number;
}

export default function Input(props: InputProps) {
  // omit keeps the rest lazy: destructuring would read every getter,
  // including children, creating a throwaway copy that breaks hydration.
  const others = omit(props, "label", "error", "class", "required", "maxLength", "minLength", "maxlength", "minlength", "size", "id", "onInput");

  const generatedId = createUniqueId();
  const inputId = () => props.id ?? generatedId;
  const maxLength = () => props.maxLength ?? props.maxlength;
  const minLength = () => props.minLength ?? props.minlength;
  const size = () => props.size ?? "md";

  const charCount = createMemo(() => {
    const val = props.value ?? "";
    return maxLength() ? `${String(val).length}/${maxLength()}` : "";
  });

  const isNearLimit = createMemo(() => {
    const val = props.value ?? "";
    return maxLength() ? (Number(maxLength()) - String(val).length) <= 10 : false;
  });

  const hasCounter = createMemo(() => !!maxLength());

  const inputClass = () => [
    fieldControlClass({ size: size(), error: !!props.error }),
    hasCounter() && "pr-20",
    props.class,
  ];

  const handleInput = (e: InputEvent) => {
    const target = e.target as HTMLInputElement;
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
      handler(e as InputEvent & { currentTarget: HTMLInputElement; target: HTMLInputElement });
    }
  };

  const errorId = () => `${inputId()}-error`;

  return (
    <div class="w-full">
      <Show when={props.label}>
        <label for={inputId()} class={fieldLabelClass(size())}>
          {props.label}
          <Show when={props.required}>
            <span class={fieldRequiredMark}>*</span>
          </Show>
        </label>
      </Show>
      <div class="relative">
        <input
          id={inputId()}
          class={inputClass()}
          {...others}
          required={props.required}
          maxlength={maxLength()}
          minlength={minLength()}
          onInput={onInputHandler}
          aria-invalid={props.error ? "true" : (props["aria-invalid"] ?? "false")}
          aria-describedby={props.error ? [props["aria-describedby"], errorId()].filter(Boolean).join(" ") : props["aria-describedby"]}
        />
        <Show when={hasCounter()}>
          <span class={[fieldCounter, isNearLimit() ? fieldCounterWarn : fieldCounterIdle]}>
            {charCount()}
          </span>
        </Show>
      </div>
      <Show when={props.error}>
        <p id={errorId()} class={fieldError} role="alert">
          {props.error}
        </p>
      </Show>
    </div>
  );
}
