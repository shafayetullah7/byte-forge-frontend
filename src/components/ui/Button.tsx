import type { JSX } from "@solidjs/web";
import { Show, omit } from "solid-js";
import {
  buttonBase,
  buttonSizes,
  buttonVariants,
  type ButtonVariant,
  type ButtonSize,
} from "./button-styles";

export interface ButtonProps
  extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export default function Button(props: ButtonProps) {
  // omit keeps the rest lazy: destructuring would read every getter,
  // including children, creating a throwaway copy that breaks hydration.
  const others = omit(props, "variant", "size", "class", "children", "loading", "disabled");

  const variant = () => props.variant || "primary";
  const size = () => props.size || "md";

  const classes = () => [buttonBase, buttonSizes[size()], buttonVariants[variant()], props.class];

  return (
    <button 
      class={classes()} 
      disabled={props.loading || props.disabled}
      {...others}
    >
      <Show when={props.loading}>
        <svg 
          class="animate-spin -ml-1 mr-2 h-4 w-4 text-current" 
          xmlns="http://www.w3.org/2000/svg" 
          fill="none" 
          viewBox="0 0 24 24"
        >
          <circle 
            class="opacity-25" 
            cx="12" 
            cy="12" 
            r="10" 
            stroke="currentColor" 
            stroke-width="4"
          />
          <path 
            class="opacity-75" 
            fill="currentColor" 
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      </Show>
      {props.children}
    </button>
  );
}
