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
    const local = props;
    const others = () => {
        const { variant, size, class: _class, children, ...attributes } = props;
        return attributes;
    };

    const variant = () => local.variant || "primary";
    const size = () => local.size || "md";

    const classes = () => `${buttonBase} ${buttonSizes[size()]} ${buttonVariants[variant()]} ${local.class || ""
        }`;

    return (
        <a class={classes()} {...others()}>
            {local.children}
        </a>
    );
}
