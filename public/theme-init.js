// Blocking, before styles: keep validation aligned with useTheme.ts.
(() => {
    let preference = "system";

    try {
        const saved = localStorage.getItem("fear.theme.preference");

        if (saved === "light" || saved === "dark") {
            preference = saved;
        }
    }
    catch {
        /* Storage is optional. */
    }

    const root = document.documentElement;

    root.dataset.themePreference = preference;
    root.dataset.mode = preference === "system"
        ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
        : preference;
})();
