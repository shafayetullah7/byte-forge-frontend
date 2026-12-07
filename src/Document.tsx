import type { ParentProps } from "solid-js";
import { getRequestEvent, HydrationScript, isServer } from "@solidjs/web";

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
        {/* Blocking static script applies the selected theme before first paint. */}
        <script src="/theme-bootstrap.js"></script>
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
}
