<template>
    <section
        class="app-page"
        aria-labelledby="transactions-title"
    >
        <h1
            id="transactions-title"
            class="sr-only"
        >
            Transactions
        </h1>
        <p class="placeholder-text">
            Your full transaction history will be available here soon.
        </p>
        <RouterLink
            class="back-link"
            :to="{ name: 'home' }"
        >
            Back to home
        </RouterLink>
    </section>
</template>

<script setup lang="ts">
    import { RouterLink } from "vue-router";
</script>

<style scoped>
    .placeholder-text {
        margin: 0 0 16px;
        color: var(--app-text-muted);
        line-height: 1.5;
    }

    .back-link {
        display: inline-flex;
        align-items: center;
        min-height: 44px;
        color: var(--color-primary);
        text-underline-offset: 4px;
    }
</style>
