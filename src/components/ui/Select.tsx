import type { JSX } from "@solidjs/web";
import { For, Show, createUniqueId, omit } from "solid-js";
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
  // omit keeps the rest lazy: destructuring would read every getter,
  // including children, creating a throwaway copy that breaks hydration.
  const rest = omit(props, "label", "options", "error", "class", "value", "id", "placeholder", "required", "size");
  const generatedId = createUniqueId();
  const id = () => props.id ?? generatedId;
  const errorId = () => `${id()}-error`;
  const size = () => props.size ?? "md";

  return (
    <div class="w-full">
      <Show when={props.label}>
        <label for={id()} class={fieldLabelClass(size())}>
          {props.label}
          <Show when={props.required}>
            <span class={fieldRequiredMark}>*</span>
          </Show>
        </label>
      </Show>
      <select
        {...rest}
        id={id()}
        value={props.value ?? ""}
        class={[fieldControlClass({ size: size(), error: !!props.error }), props.class]}
        required={props.required}
        aria-invalid={props.error ? "true" : (props["aria-invalid"] ?? "false")}
        aria-describedby={props.error ? [props["aria-describedby"], errorId()].filter(Boolean).join(" ") : props["aria-describedby"]}
      >
        <option value="" disabled>
          {props.placeholder || "Select an option"}
        </option>
        <For each={props.options}>
          {(option) => <option value={option.value}>{option.label}</option>}
        </For>
      </select>
      <Show when={props.error}>
        <p id={errorId()} class={fieldError} role="alert">
          {props.error}
        </p>
      </Show>
    </div>
  );
}
