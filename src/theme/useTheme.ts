import { readonly, ref } from "vue";

export type ThemePreference = "system" | "light" | "dark";
export type ThemeMode = "light" | "dark";

const STORAGE_KEY = "fear.theme.preference";
const preference = ref<ThemePreference>("system");
const resolvedMode = ref<ThemeMode>("light");
let media: MediaQueryList | undefined;

function resolveMode(): void {
    resolvedMode.value = preference.value === "system"
        ? (media?.matches ? "dark" : "light")
        : preference.value;

    document.documentElement.dataset.mode = resolvedMode.value;
    document.documentElement.dataset.themePreference = preference.value;
}

function onSystemChange(): void {
    if (preference.value === "system") {
        resolveMode();
    }
}

function initialize(): void {
    if (media || typeof window === "undefined") {
        return;
    }

    media = window.matchMedia("(prefers-color-scheme: dark)");

    // Read bootstrap state first, so initialization cannot undo the first paint.
    const initial = document.documentElement.dataset.themePreference;

    if (initial === "light" || initial === "dark") {
        preference.value = initial;
    }

    media.addEventListener("change", onSystemChange);
    resolveMode();
}

function setPreference(value: ThemePreference): void {
    if (value !== "system" && value !== "light" && value !== "dark") {
        throw new TypeError("Invalid theme preference");
    }

    initialize();
    preference.value = value;
    resolveMode();

    try {
        if (value === "system") {
            localStorage.removeItem(STORAGE_KEY);
        }
        else {
            localStorage.setItem(STORAGE_KEY, value);
        }
    } catch {
        /* Keep the selection for this session if storage is unavailable. */
    }
}

const theme = {
    preference: readonly(preference),
    resolvedMode: readonly(resolvedMode),
    setPreference,
};

/** Shared browser theme state; no component-owned media listeners. */
export function useTheme() {
    initialize();
    return theme;
}

if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        media?.removeEventListener("change", onSystemChange);
        media = undefined;
    });
}
