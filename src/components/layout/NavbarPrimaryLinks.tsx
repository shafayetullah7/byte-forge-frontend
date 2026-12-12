import { useLocation } from "@solidjs/router";
import { For, Show, createMemo } from "solid-js";
import { useI18n } from "~/i18n";
import { config } from "~/lib/config";
import {
  NAV_PRIMARY_LINKS,
  NAV_MOBILE_ONLY_LINKS,
  NAV_DESKTOP_ACTIVE_CLASS,
  NAV_DESKTOP_LINK_CLASS,
  NAV_MOBILE_ACTIVE_CLASS,
  NAV_MOBILE_LINK_CLASS,
} from "./navPrimaryLinks";

export interface NavbarPrimaryLinksProps {
  variant: "desktop" | "mobile";
  onLinkClick?: () => void;
}

export function NavbarPrimaryLinks(props: NavbarPrimaryLinksProps) {
  const { t } = useI18n();
  const location = useLocation();
  const active = (href: string, end = false) => {
    const path = location.pathname.replace(/\/+$/, "") || "/";
    const target = href.replace(/\/+$/, "") || "/";
    return path === target || (!end && target !== "/" && path.startsWith(target + "/"));
  };
  const isDesktop = () => props.variant === "desktop";

  const primaryLinks = createMemo(() =>
    NAV_PRIMARY_LINKS.filter(
      (link) => !link.requiresCampaigns || config.campaignsEnabled,
    ),
  );

  const mobileLink = (link: { href: string; end?: boolean }, labelKey: string) => (
    <a
      href={link.href}
      class={[NAV_MOBILE_LINK_CLASS, active(link.href, link.end) ? NAV_MOBILE_ACTIVE_CLASS : ""]}
      aria-current={active(link.href, link.end) ? "page" : undefined}
      onClick={() => props.onLinkClick?.()}
    >
      {t(labelKey)}
    </a>
  );

  return (
    <>
      <Show when={!isDesktop()}>
        <For each={NAV_MOBILE_ONLY_LINKS}>
          {(link) => mobileLink(link, link.labelKey)}
        </For>
      </Show>
      <For each={primaryLinks()}>
        {(link) => (
          <a
            href={link.href}
            class={[isDesktop() ? NAV_DESKTOP_LINK_CLASS : NAV_MOBILE_LINK_CLASS, active(link.href) ? (isDesktop() ? NAV_DESKTOP_ACTIVE_CLASS : NAV_MOBILE_ACTIVE_CLASS) : ""]}
            aria-current={active(link.href) ? "page" : undefined}
            onClick={() => { if (!isDesktop()) props.onLinkClick?.(); }}
          >
            {t(link.labelKey)}
          </a>
        )}
      </For>
    </>
  );
}
