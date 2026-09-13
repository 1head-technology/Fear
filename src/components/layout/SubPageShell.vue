<template>
    <div class="sub-page-shell">
        <header class="sub-page-bar">
            <button
                class="back-button"
                type="button"
                aria-label="Back"
                @click="goBack"
            >
                <ArrowLeft
                    :size="22"
                    :stroke-width="2"
                    aria-hidden="true"
                />
            </button>
            <p class="sub-page-title">
                {{ title }}
            </p>
        </header>

        <main class="app-content">
            <RouterView />
        </main>
    </div>
</template>

<script setup lang="ts">
    import { computed } from "vue";
    import { ArrowLeft } from "@lucide/vue";
    import { RouterView, useRoute, useRouter } from "vue-router";

    const route = useRoute();
    const router = useRouter();

    const title = computed(() => typeof route.meta.title === "string" ? route.meta.title : "");

    function goBack(): void {
        if (window.history.state?.back) {
            router.back();
            return;
        }

        // Deep links and reloads have no in-app history; fall back to the route's parent.
        const fallback = route.meta.backTo;
        void router.push(fallback && typeof fallback === "object"
            ? { ...fallback, query: route.query }
            : fallback ?? { name: "home" });
    }
</script>

<style scoped lang="scss">
    @use "../../theme/layout" as *;

    .sub-page-shell {
        position: relative;
        isolation: isolate;
        width: min(100%, var(--app-shell-width));
        min-height: 100dvh;
        margin: 0 auto;
        background: var(--app-surface);
        box-shadow: var(--app-shell-shadow);
    }

    .sub-page-bar {
        position: sticky;
        top: 0;
        z-index: 10;
        isolation: isolate;
        display: flex;
        align-items: center;
        gap: 6px;
        min-height: calc(var(--app-header-height) + env(safe-area-inset-top));
        padding: calc(10px + env(safe-area-inset-top)) max(var(--app-gutter), env(safe-area-inset-right)) 10px max(calc(var(--app-gutter) - 6px), env(safe-area-inset-left));
    }

    .sub-page-bar::before {
        position: absolute;
        z-index: -1;
        inset: 0;
        content: "";
        pointer-events: none;
    }

    @supports ((-webkit-backdrop-filter: blur(1px)) or (backdrop-filter: blur(1px))) {
        .sub-page-bar::before {
            -webkit-backdrop-filter: blur(3px);
            backdrop-filter: blur(3px);
            -webkit-mask-image: linear-gradient(to bottom, black 0%, rgb(0 0 0 / 0.72) 45%, transparent 100%);
            mask-image: linear-gradient(to bottom, black 0%, rgb(0 0 0 / 0.72) 45%, transparent 100%);
        }
    }

    .back-button {
        display: grid;
        flex: 0 0 auto;
        width: 44px;
        height: 44px;
        place-items: center;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: transparent;
        color: var(--app-text);
        transition: background 120ms var(--app-ease), transform 120ms var(--app-ease);
    }

    .back-button:hover {
        background: var(--app-sunken);
    }

    .back-button:focus-visible {
        outline: 2px solid var(--color-primary);
        outline-offset: 2px;
        box-shadow: none;
    }

    .back-button:active {
        transform: scale(0.94);
    }

    .sub-page-title {
        min-width: 0;
        margin: 0;
        overflow: hidden;
        color: var(--app-text);
        font-size: 1.125rem;
        font-weight: 650;
        line-height: 1.3;
        letter-spacing: -0.025em;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .app-content {
        min-height: calc(100dvh - var(--app-header-height) - env(safe-area-inset-top));
        padding: var(--app-space-5) max(var(--app-gutter), env(safe-area-inset-right)) calc(var(--app-space-7) + env(safe-area-inset-bottom)) max(var(--app-gutter), env(safe-area-inset-left));
    }

    @include reduced-motion {
        .back-button {
            transition: none;
        }
    }
</style>
