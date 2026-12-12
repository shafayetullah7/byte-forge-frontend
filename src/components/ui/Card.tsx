import type { JSX } from "@solidjs/web";
import { Show, omit } from "solid-js";

export interface CardProps extends JSX.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "bordered" | "tinted";
  title?: string;
  description?: string;
}

export default function Card(props: CardProps) {
  // omit keeps the rest lazy: destructuring would read every getter,
  // including children, creating a throwaway copy that breaks hydration.
  const others = omit(props, "variant", "class", "title", "description", "children");

  const variant = () => props.variant || "default";

  // Base styles
  const baseStyles = "flat-card transition-standard bg-white dark:bg-forest-800 rounded-2xl shadow-sm";

  // Variant styles
  const variantStyles = {
    default: "border border-gray-200 dark:border-gray-700",
    bordered: "border-2 border-gray-200 dark:border-gray-700 hover:border-forest-300",
    tinted: "bg-forest-50 dark:bg-forest-900/50 border-transparent",
  };

  const classes = () => [baseStyles, variantStyles[variant()], "p-6", props.class];

  return (
    <div class={classes()} {...others}>
      <Show when={props.title}>
        <h3 class="h5 mb-2">
          {props.title}
        </h3>
      </Show>
      <Show when={props.description}>
        <p class="body-small text-forest-700/70 dark:text-gray-400 mb-4">
          {props.description}
        </p>
      </Show>
      {props.children}
    </div>
  );
}
