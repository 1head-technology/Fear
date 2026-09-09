<template>
    <main class="not-found-view">
        <section
            class="not-found-content"
            aria-labelledby="not-found-title"
        >
            <h1 id="not-found-title">
                Page not found
            </h1>
            <p>
                This address may be outdated or mistyped. Return home to continue.
            </p>
            <RouterLink
                class="home-link"
                :to="{ name: 'home' }"
            >
                Return home
            </RouterLink>
        </section>
    </main>
</template>

<script setup lang="ts">
    import { RouterLink } from "vue-router";
</script>

<style scoped>
    .not-found-view {
        display: grid;
        min-height: 100dvh;
        padding: max(24px, env(safe-area-inset-top)) max(24px, env(safe-area-inset-right)) max(24px, env(safe-area-inset-bottom)) max(24px, env(safe-area-inset-left));
        place-items: center;
    }

    .not-found-content {
        width: min(100%, 32rem);
        text-align: center;
    }

    h1 {
        margin: 0;
        color: var(--app-text);
        font-size: clamp(2rem, 8vw, 3.5rem);
        font-weight: 850;
        line-height: 1.05;
        letter-spacing: -0.04em;
        text-wrap: balance;
    }

    p {
        margin: 16px auto 28px;
        color: var(--app-text-muted);
        font-size: 1rem;
        line-height: 1.6;
        text-wrap: pretty;
    }

    .home-link {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 48px;
        padding: 12px 20px;
        border-radius: var(--app-radius-md);
        background: var(--color-primary);
        color: var(--color-on-primary);
        font-weight: 750;
        text-decoration: none;
    }

    .home-link:hover {
        background: var(--color-primary-hover);
        color: var(--color-on-primary);
    }
</style>
