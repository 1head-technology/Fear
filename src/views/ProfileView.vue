<template>
    <section
        class="app-page"
        aria-labelledby="profile-title"
    >
        <h1
            id="profile-title"
            class="sr-only"
        >
            Profile
        </h1>

        <div class="identity-card">
            <span
                class="identity-avatar"
                aria-hidden="true"
            >{{ initials }}</span>
            <span class="identity-details">
                <span class="identity-name">{{ displayName }}</span>
                <span class="identity-email">{{ auth.user?.email }}</span>
            </span>
        </div>

        <PasskeysCard />

        <fieldset class="appearance-card">
            <legend class="appearance-legend">
                Appearance
            </legend>

            <div class="appearance-options">
                <label
                    v-for="option in themeOptions"
                    :key="option.value"
                    class="appearance-option"
                    :data-selected="theme.preference.value === option.value"
                >
                    <input
                        class="sr-only"
                        type="radio"
                        name="theme-preference"
                        :value="option.value"
                        :checked="theme.preference.value === option.value"
                        @change="theme.setPreference(option.value)"
                    >
                    <component
                        :is="option.icon"
                        :size="17"
                        :stroke-width="2.1"
                        aria-hidden="true"
                    />
                    {{ option.label }}
                </label>
            </div>
        </fieldset>

        <button
            class="sign-out"
            type="button"
            @click="signOut"
        >
            <span
                class="sign-out-tile"
                aria-hidden="true"
            >
                <LogOut
                    :size="18"
                    :stroke-width="2.1"
                />
            </span>
            Sign out
        </button>
    </section>
</template>

<script setup lang="ts">
    import { computed, type Component } from "vue";
    import { useRouter } from "vue-router";
    import { LogOut, Monitor, Moon, Sun } from "@lucide/vue";
    import { useAuthStore } from "../stores/auth";
    import { useTheme, type ThemePreference } from "../composables/useTheme";
    import PasskeysCard from "../components/profile/PasskeysCard.vue";
    import { userFirstName, userInitials } from "../utils/user";

    interface ThemeOption {
        value: ThemePreference;
        label: string;
        icon: Component;
    }

    const auth = useAuthStore();
    const router = useRouter();
    const theme = useTheme();

    const themeOptions: ThemeOption[] = [
        { value: "system", label: "System", icon: Monitor },
        { value: "light", label: "Light", icon: Sun },
        { value: "dark", label: "Dark", icon: Moon },
    ];

    const initials = computed(() => userInitials(auth.user));
    const displayName = computed(() => auth.user?.name.trim() || userFirstName(auth.user));

    async function signOut(): Promise<void> {
        auth.clearSession();
        await router.replace({ name: "sign-in" });
    }
</script>

<style scoped lang="scss">
    @use "../theme/layout" as *;

    .identity-card {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: var(--app-space-5) var(--app-space-4);
        border-radius: var(--app-radius-xl);
        background: var(--app-card);
        box-shadow: var(--app-shadow-float);
    }

    .identity-avatar {
        display: grid;
        flex: 0 0 auto;
        place-items: center;
        width: 52px;
        height: 52px;
        border-radius: 50%;
        background: var(--color-primary);
        color: var(--color-on-primary);
        box-shadow: var(--app-avatar-shadow);
        font-size: var(--app-text-base);
        font-weight: 650;
        letter-spacing: -0.02em;
    }

    .identity-details {
        display: flex;
        flex-direction: column;
        gap: var(--app-space-1);
        min-width: 0;
        overflow-wrap: anywhere;
    }

    .identity-name {
        color: var(--app-text);
        font-size: var(--app-text-lg);
        font-weight: 650;
        line-height: 1.3;
        letter-spacing: var(--app-tracking-snug);
    }

    .identity-email {
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
        font-weight: 500;
        line-height: 1.5;
    }

    .appearance-card {
        min-width: 0;
        margin: var(--app-space-5) 0 0;
        padding: 16px;
        border: 0;
        border-radius: var(--app-radius-xl);
        background: var(--app-card);
        box-shadow: var(--app-shadow-float);
    }

    /* A legend is positioned over the fieldset edge; floating returns it to flow. */
    .appearance-legend {
        float: left;
        width: 100%;
        margin-bottom: var(--app-space-4);
        padding: 0;
        color: var(--app-text);
        font-size: var(--app-text-base);
        font-weight: 650;
        line-height: 1.3;
        letter-spacing: var(--app-tracking-snug);
    }

    .appearance-options {
        clear: both;
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 6px;
        padding: 5px;
        border-radius: 999px;
        background: var(--app-sunken);
    }

    .appearance-option {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        min-height: 44px;
        min-width: 0;
        padding: var(--app-space-2) var(--app-space-1);
        border-radius: 999px;
        color: var(--app-text-muted);
        cursor: pointer;
        font-size: var(--app-text-sm);
        font-weight: 500;
        line-height: 1.3;
        transition: color 120ms var(--app-ease), background 120ms var(--app-ease);
    }

    .appearance-option[data-selected="true"] {
        background: var(--app-card);
        color: var(--app-text);
        box-shadow: var(--app-shadow-float);
        font-weight: 600;
    }

    .appearance-option:has(:focus-visible) {
        outline: 2px solid var(--color-primary);
        outline-offset: 2px;
    }

    .appearance-option svg {
        flex: 0 0 auto;
    }

    .sign-out {
        display: flex;
        align-items: center;
        gap: 14px;
        width: 100%;
        min-height: 64px;
        margin-top: var(--app-space-7);
        padding: 12px 16px;
        border: 0;
        border-radius: var(--app-radius-xl);
        background: transparent;
        box-shadow: none;
        color: var(--color-danger-foreground);
        font-size: var(--app-text-md);
        font-weight: 600;
        letter-spacing: var(--app-tracking-snug);
        text-align: left;
        transition: background 120ms var(--app-ease);
    }

    .sign-out:hover {
        background: var(--app-sunken);
    }

    .sign-out:focus-visible {
        outline: 2px solid var(--color-danger-foreground);
        outline-offset: 3px;
    }

    .sign-out:active {
        background: var(--color-danger-background);
    }

    @media (hover: hover) and (pointer: fine) {
        .appearance-option:hover:not([data-selected="true"]) {
            color: var(--app-text);
            background: color-mix(in oklch, var(--app-card) 55%, transparent);
        }
    }

    .sign-out-tile {
        display: grid;
        flex: 0 0 auto;
        place-items: center;
        width: 40px;
        height: 40px;
        border-radius: 13px;
        background: var(--color-danger-background);
    }

    @include compact {
        .appearance-option {
            flex-direction: column;
            gap: var(--app-space-1);
            min-height: 56px;
            padding: var(--app-space-1);
            font-size: var(--app-text-xs);
            line-height: 1.15;
            text-align: center;
        }
    }

    @include reduced-motion {
        .appearance-option,
        .sign-out {
            transition: none;
        }
    }
</style>
