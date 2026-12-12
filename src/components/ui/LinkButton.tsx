import { omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
    buttonBase,
    buttonSizes,
    buttonVariants,
    type ButtonVariant,
    type ButtonSize,
} from "./button-styles";

export interface LinkButtonProps extends JSX.AnchorHTMLAttributes<HTMLAnchorElement> {
    variant?: ButtonVariant;
    size?: ButtonSize;
    class?: string;
    children?: JSX.Element;
}

export default function LinkButton(props: LinkButtonProps) {
    // omit keeps the rest lazy: destructuring would read every getter,
    // including children, creating a throwaway copy that breaks hydration.
    const others = omit(props, "variant", "size", "class", "children");

    const variant = () => props.variant || "primary";
    const size = () => props.size || "md";

    const classes = () => [buttonBase, buttonSizes[size()], buttonVariants[variant()], props.class];

    return (
        <a class={classes()} {...others}>
            {props.children}
        </a>
    );
}
