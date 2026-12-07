import type { JSX } from "@solidjs/web";
import { For, Show, createUniqueId } from "solid-js";
import {
  fieldControlClass,
  fieldError,
  fieldLabelClass,
  fieldRequiredMark,
  type FieldSize,
} from "./field-styles";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps
  extends Omit<JSX.SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  label?: string;
  options: SelectOption[];
  error?: string;
  placeholder?: string;
  required?: boolean;
  size?: FieldSize;
}

export function Select(props: SelectProps) {
  const local = props;
  const rest = () => {
    const { label, options, error, class: _class, value, id, placeholder, required, size, ...attributes } = props;
    return attributes;
  };
  const generatedId = createUniqueId();
  const id = () => local.id ?? generatedId;
  const errorId = () => `${id()}-error`;
  const size = () => local.size ?? "md";

  return (
    <div class="w-full">
      <Show when={local.label}>
        <label for={id()} class={fieldLabelClass(size())}>
          {local.label}
          <Show when={local.required}>
            <span class={fieldRequiredMark}>*</span>
          </Show>
        </label>
      </Show>
      <select
        {...rest()}
        id={id()}
        value={local.value ?? ""}
        class={[fieldControlClass({ size: size(), error: !!local.error }), local.class]}
        required={local.required}
        aria-invalid={local.error ? "true" : (local["aria-invalid"] ?? "false")}
        aria-describedby={local.error ? [local["aria-describedby"], errorId()].filter(Boolean).join(" ") : local["aria-describedby"]}
      >
        <option value="" disabled>
          {local.placeholder || "Select an option"}
        </option>
        <For each={local.options}>
          {(option) => <option value={option.value}>{option.label}</option>}
        </For>
      </select>
      <Show when={local.error}>
        <p id={errorId()} class={fieldError} role="alert">
          {local.error}
        </p>
      </Show>
    </div>
  );
}
