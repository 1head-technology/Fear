<template>
    <div class="navigation-positioner">
        <nav
            class="app-navigation"
            :class="{ 'has-active-item': activeIndex >= 0, 'is-compact': isCompact }"
            :style="{
                '--navigation-active-index': Math.max(activeIndex, 0),
                '--navigation-item-count': navigationItems.length,
            }"
            aria-label="Primary navigation"
        >
            <span
                ref="indicator"
                class="navigation-indicator"
                aria-hidden="true"
            />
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
                <span class="navigation-label">{{ item.label }}</span>
            </RouterLink>
        </nav>
    </div>
</template>

<script setup lang="ts">
    import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch, type Component } from "vue";
    import { House, List, Wallet } from "@lucide/vue";
    import { RouterLink, useRoute } from "vue-router";

    interface NavigationItem {
        label: string;
        name: "home" | "transactions" | "accounts";
        icon: Component;
    }

    const route = useRoute();
    const navigationItems: NavigationItem[] = [
        { name: "home", label: "Home", icon: House },
        { name: "transactions", label: "Activity", icon: List },
        { name: "accounts", label: "Accounts", icon: Wallet },
    ];
    const activeRouteName = computed(() => route.name === "transaction-detail" ? "transactions" : route.name);
    const activeIndex = computed(() => {
        return navigationItems.findIndex((item) => item.name === activeRouteName.value);
    });
    const indicator = useTemplateRef<HTMLElement>("indicator");
    const isCompact = ref(false);
    let travelAnimation: Animation | undefined;
    let reducedMotion: MediaQueryList | undefined;

    function updateScrollState() {
        isCompact.value = window.scrollY > 0;
    }

    function cancelTravel() {
        travelAnimation?.cancel();
        travelAnimation = undefined;
    }

    onMounted(() => {
        reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        reducedMotion.addEventListener("change", cancelTravel);
        updateScrollState();
        window.addEventListener("scroll", updateScrollState, { passive: true });
    });

    onBeforeUnmount(() => {
        cancelTravel();
        reducedMotion?.removeEventListener("change", cancelTravel);
        window.removeEventListener("scroll", updateScrollState);
    });

    watch(activeIndex, (destination, origin) => {
        const element = indicator.value;

        if (!element || destination < 0 || origin < 0 || reducedMotion?.matches) {
            cancelTravel();
            return;
        }

        const currentTransform = getComputedStyle(element).transform;
        const matrix = new DOMMatrixReadOnly(currentTransform);
        const width = element.offsetWidth;

        if (width === 0) {
            cancelTravel();
            return;
        }

        const start = matrix.m41 / width;
        const distance = destination - start;
        const stretch = Math.min(Math.abs(distance), 3) * 0.25;

        cancelTravel();
        travelAnimation = element.animate([
            { transform: currentTransform, offset: 0 },
            {
                transform: `translateX(${(start + distance * 0.45) * 100}%) scale(${1 + stretch}, 0.74)`,
                offset: 0.4,
            },
            {
                transform: `translateX(${(start + distance * 0.9) * 100}%) scale(0.96, 1.02)`,
                offset: 0.75,
            },
            { transform: `translateX(${destination * 100}%) scale(1, 1)`, offset: 1 },
        ], {
            duration: 360 + Math.min(Math.abs(distance), 3) * 35,
            easing: "cubic-bezier(0.22, 0.7, 0.25, 1)",
        });
    });
</script>

<style scoped lang="scss">
    @use "../../theme/layout" as *;

    .navigation-positioner {
        position: fixed;
        inset: auto 0 0 0;
        z-index: 20;

        padding: 7px 7px max(var(--app-nav-inset), env(safe-area-inset-bottom)) 7px;

        display: flex;
        align-items: center;
        justify-content: center;

        background: linear-gradient(to top, var(--app-card), transparent);
        backdrop-filter: blur(1px);
        pointer-events: none;
    }

    .app-navigation {
        --navigation-padding: 3px;
        --navigation-motion: 420ms cubic-bezier(0.22, 1, 0.36, 1);

        padding: var(--navigation-padding);

        width: min(100%, 456px);

        position: relative;
        isolation: isolate;
        overflow: hidden;

        display: grid;
        grid-template-columns: repeat(var(--navigation-item-count), minmax(0, 1fr));

        border: 1px solid var(--app-glass-border);
        border-radius: 4444px;

        background: var(--app-glass-tint);
        box-shadow: var(--app-glass-shadow), var(--app-glass-rim);
        backdrop-filter: blur(20px) saturate(1.15);
        -webkit-backdrop-filter: blur(20px) saturate(1.15);
        pointer-events: auto;
        transition: width var(--navigation-motion);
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
        position: relative;
        z-index: 1;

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
            min-height var(--navigation-motion),
            gap var(--navigation-motion);
    }

    .navigation-link svg {
        flex-shrink: 0;
    }

    .navigation-label {
        max-height: 1em;
        opacity: 1;
        transform: translateY(0);
        transition:
            max-height var(--navigation-motion),
            opacity 240ms var(--app-ease) 60ms,
            transform var(--navigation-motion);
    }

    .app-navigation.is-compact {
        width: min(calc(100% - 48px), 344px);
    }

    .app-navigation.is-compact .navigation-link {
        min-height: 48px;
        gap: 0;
    }

    .app-navigation.is-compact .navigation-label {
        max-height: 0;
        opacity: 0;
        transform: translateY(4px);
        transition-delay: 0s;
    }

    .navigation-indicator {
        position: absolute;
        inset-block: var(--navigation-padding);
        left: var(--navigation-padding);
        width: calc((100% - 2 * var(--navigation-padding)) / var(--navigation-item-count));

        border-radius: inherit;
        background: var(--app-nav-active);
        box-shadow: var(--app-nav-active-shadow);
        opacity: 0;
        pointer-events: none;
        transform: translateX(calc(var(--navigation-active-index) * 100%));
        transition: opacity 120ms var(--app-ease);
    }

    .app-navigation.has-active-item .navigation-indicator {
        opacity: 1;
    }

    .navigation-link:hover {
        color: var(--app-text);
        text-decoration: none;
    }

    .navigation-link[aria-current="page"] {
        color: var(--color-primary);
        font-weight: 650;
    }

    @include compact {
        .app-navigation {
            --navigation-padding: 5px;
        }

        .navigation-link {
            min-height: 56px;
            font-size: 0.6875rem;
        }
    }

    @include reduced-motion {
        .app-navigation,
        .navigation-link {
            transition: none;
        }

        .navigation-label {
            transform: none;
            transition: opacity 100ms linear;
        }

        .app-navigation.is-compact .navigation-label {
            transform: none;
        }
    }
</style>
