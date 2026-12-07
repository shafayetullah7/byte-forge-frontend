import { Show } from "solid-js";
import type { Component } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  cloudinaryBlurPlaceholder,
  cloudinarySizes,
  cloudinarySrcSet,
  cloudinaryUrl,
  type CloudinaryPreset,
} from "./cloudinary-url";

export type CloudinaryImageProps = {
  url: string | null | undefined;
  preset: CloudinaryPreset;
  alt: string;
  responsive?: boolean;
  placeholder?: boolean;
  class?: string;
  imgClass?: string;
} & Pick<
  JSX.ImgHTMLAttributes<HTMLImageElement>,
  "loading" | "fetchpriority" | "decoding" | "onError"
>;

export const CloudinaryImage: Component<CloudinaryImageProps> = (props) => {
  const src = () => cloudinaryUrl(props.url, props.preset);
  const srcSet = () =>
    props.responsive ? cloudinarySrcSet(props.url, props.preset) : undefined;
  const sizes = () =>
    props.responsive ? cloudinarySizes(props.preset) : undefined;
  const blur = () =>
    props.placeholder ? cloudinaryBlurPlaceholder(props.url) : "";

  return (
    <Show when={src()}>
      <div class={props.class ?? "relative w-full h-full overflow-hidden"}>
        <Show when={blur()}>
          <img
            src={blur()}
            alt=""
            aria-hidden="true"
            class={["absolute inset-0 h-full w-full object-cover scale-105 blur-xl", props.imgClass]}
          />
        </Show>
        <img
          loading={props.loading}
          fetchpriority={props.fetchpriority}
          decoding={props.decoding}
          onError={(event) => {
            const handler = props.onError;
            if (typeof handler === "function") handler(event);
          }}
          src={src()}
          srcset={srcSet()}
          sizes={sizes()}
          alt={props.alt}
          class={["relative h-full w-full object-cover", props.imgClass]}
        />
      </div>
    </Show>
  );
};
