import type { ParentProps } from "solid-js";
import { getRequestEvent, HydrationScript, isServer } from "@solidjs/web";

// Static, trusted JavaScript. Keep inline to apply the theme before first paint.
const THEME_BOOTSTRAP = `(function(){const theme=document.cookie.match(/(?:^|;\\s*)theme=([^;]+)/)?.[1]||"system";document.documentElement.classList.toggle("dark",theme==="dark"||(theme==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches));})()`;

export default function Document(props: ParentProps) {
  const cookies = isServer ? getRequestEvent()?.request.headers.get("cookie") ?? "" : document.cookie;
  const locale = /(?:^|;\s*)locale=bn(?:;|$)/.test(cookies) ? "bn" : "en";
  const dark = /(?:^|;\s*)theme=dark(?:;|$)/.test(cookies);
  return (
    <html lang={locale} class={dark ? "dark" : ""}>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
        <script innerHTML={THEME_BOOTSTRAP} />
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
}
