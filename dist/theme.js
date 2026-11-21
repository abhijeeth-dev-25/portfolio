(() => {
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  const key = "ferric.theme";
  const valid = value => value === "dark" || value === "light";
  let preference;
  let toggle;

  try {
    const stored = localStorage.getItem(key);
    if (valid(stored)) preference = stored;
  } catch {
    // The theme remains usable when storage is unavailable.
  }

  function applyTheme() {
    const theme = preference ?? (system.matches ? "dark" : "light");
    const dark = theme === "dark";
    root.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#191714" : "#ebe3d3";
    if (toggle) toggle.setAttribute("aria-pressed", String(dark));
  }

  applyTheme();
  system.addEventListener("change", applyTheme);
  window.addEventListener("storage", event => {
    if (event.key !== key && event.key !== null) return;
    preference = valid(event.newValue) ? event.newValue : undefined;
    applyTheme();
  });

  document.addEventListener("DOMContentLoaded", () => {
    toggle = document.querySelector("#theme-toggle");
    if (!toggle) return;
    toggle.hidden = false;
    applyTheme();
    toggle.addEventListener("click", () => {
      preference = root.dataset.theme === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(key, preference);
      } catch {
        // Keep the current page's selection.
      }
      applyTheme();
    });
  });
})();
