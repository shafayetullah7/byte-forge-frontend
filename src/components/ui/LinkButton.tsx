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
    const others = () => {
        const { variant: _variant, size: _size, class: _class, children: _children, ...attributes } = props;
        return attributes;
    };

    const variant = () => props.variant || "primary";
    const size = () => props.size || "md";

    const classes = () => [buttonBase, buttonSizes[size()], buttonVariants[variant()], props.class];

    return (
        <a class={classes()} {...others()}>
            {props.children}
        </a>
    );
}
