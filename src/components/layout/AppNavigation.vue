<template>
    <div class="navigation-positioner">
        <nav
            class="app-navigation"
            aria-label="Primary navigation"
        >
            <RouterLink
                v-for="item in navigationItems"
                :key="item.name"
                class="navigation-link"
                :to="{ name: item.name }"
                :aria-current="route.name === item.name ? 'page' : undefined"
            >
                <component
                    :is="item.icon"
                    :size="21"
                    :stroke-width="1.9"
                    aria-hidden="true"
                />
                <span>{{ item.label }}</span>
            </RouterLink>
        </nav>
    </div>
</template>

<script setup lang="ts">
    import { type Component } from "vue";
    import { House, Target, Wallet, WalletCards} from "@lucide/vue";
    import { RouterLink, useRoute } from "vue-router";

    interface NavigationItem {
        label: string;
        name: "home" | "budgets" | "goals" | "accounts";
        icon: Component;
    }

    const route = useRoute();
    const navigationItems: NavigationItem[] = [
        { name: "home", label: "Home", icon: House },
        { name: "budgets", label: "Budgets", icon: WalletCards },
        { name: "goals", label: "Goals", icon: Target },
        { name: "accounts", label: "Accounts", icon: Wallet },
    ];
</script>

<style scoped lang="scss">
    @use "../../theme/layout" as *;

    .navigation-positioner {
        position: fixed;
        bottom: max(var(--app-nav-inset), env(safe-area-inset-bottom));
        left: 50%;

        z-index: 20;
        display: flex;
        justify-content: center;
        width: min(
            calc(100% - (2 * var(--app-nav-inset))),
            calc(var(--app-shell-width) - (2 * var(--app-nav-inset)))
        );
        pointer-events: none;
        transform: translateX(-50%);
    }

    .app-navigation {
        padding: 3px;

        width: min(100%, 456px);

        position: relative;
        isolation: isolate;
        overflow: hidden;

        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));

        border: 1px solid var(--app-glass-border);
        border-radius: 4444px;

        background: var(--app-glass-tint);
        box-shadow: var(--app-glass-shadow), var(--app-glass-rim);
        backdrop-filter: blur(20px) saturate(1.15);
        -webkit-backdrop-filter: blur(20px) saturate(1.15);
        pointer-events: auto;
    }

    .app-navigation::before {
        position: absolute;
        z-index: -1;
        inset: 0;

        border-radius: inherit;
        background: var(--app-glass-sheen);
        content: "";
        pointer-events: none;
    }

    .navigation-link {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 5px;

        min-width: 0;
        min-height: 58px;

        border-radius: 4444px;

        color: var(--app-text-muted);
        font-size: 0.75rem;
        font-weight: 500;
        line-height: 1;
        letter-spacing: -0.01em;
        text-decoration: none;
        transition:
            color 120ms var(--app-ease),
            background 160ms var(--app-ease);
    }

    .navigation-link:hover {
        color: var(--app-text);
        text-decoration: none;
    }

    .navigation-link[aria-current="page"] {
        background: var(--app-nav-active);
        box-shadow: var(--app-nav-active-shadow);
        color: var(--color-primary);
        font-weight: 650;
    }

    @include compact {
        .app-navigation {
            padding: 6px;
        }

        .navigation-link {
            min-height: 56px;
            font-size: 0.6875rem;
        }
    }

    @include reduced-motion {
        .navigation-link {
            transition: none;
        }
    }
</style>
