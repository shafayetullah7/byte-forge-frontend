// Apply the explicit or system theme before hydration and the first paint.
(() => {
  const theme = document.cookie.match(/(?:^|;\s*)theme=([^;]+)/)?.[1] || "system";
  document.documentElement.classList.toggle(
    "dark",
    theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches),
  );
})();
