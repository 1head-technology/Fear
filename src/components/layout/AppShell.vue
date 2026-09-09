<template>
    <div class="app-shell">
        <AppHeader />

        <main class="app-content">
            <RouterView />
        </main>

        <AppNavigation />
    </div>
</template>

<script setup lang="ts">
    import { RouterView } from "vue-router";
    import AppHeader from "./AppHeader.vue";
    import AppNavigation from "./AppNavigation.vue";
</script>

<style scoped lang="scss">
    @use "../../theme/layout" as *;

    .app-shell {
        position: relative;
        isolation: isolate;
        width: min(100%, var(--app-shell-width));
        min-height: 100dvh;
        margin: 0 auto;
        background: var(--app-surface);
        box-shadow: var(--app-shell-shadow);
    }

    .app-content {
        min-height: calc(100dvh - var(--app-header-height) - env(safe-area-inset-top));
        padding: 26px max(var(--app-gutter), env(safe-area-inset-right)) calc(var(--app-nav-clearance) + env(safe-area-inset-bottom)) max(var(--app-gutter), env(safe-area-inset-left));
    }

    @include above-shell {
        .app-shell {
            min-height: 100dvh;
        }
    }
</style>
