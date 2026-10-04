<template>
    <main class="legal-page">
        <nav
            class="legal-nav"
            aria-label="Legal"
        >
            <RouterLink
                class="back-link"
                to="/"
            >
                <ChevronLeft
                    :size="18"
                    :stroke-width="2.4"
                    aria-hidden="true"
                />
                Back to the app
            </RouterLink>
            <RouterLink
                class="sibling-link"
                :to="{ name: sibling.name }"
            >
                {{ sibling.label }}
            </RouterLink>
        </nav>

        <article
            class="legal-article"
            :aria-labelledby="`${id}-title`"
        >
            <header class="legal-header">
                <h1 :id="`${id}-title`">
                    {{ title }}
                </h1>
                <p class="legal-updated">
                    Last updated {{ legal.lastUpdated }}
                </p>
                <p class="legal-summary">
                    {{ summary }}
                </p>
            </header>

            <slot />
        </article>
    </main>
</template>

<script setup lang="ts">
    import { computed } from "vue";
    import { RouterLink } from "vue-router";
    import { ChevronLeft } from "@lucide/vue";
    import { legal } from "../../utils/legal";

    const props = defineProps<{
        id: "privacy" | "terms";
        title: string;
        summary: string;
    }>();

    const sibling = computed(() => {
        if (props.id === "privacy") {
            return { name: "terms", label: "Terms of use" };
        }

        return { name: "privacy", label: "Privacy policy" };
    });
</script>

<style scoped>
    .legal-page {
        width: min(100%, 680px);
        margin: 0 auto;
        padding:
            max(20px, env(safe-area-inset-top))
            max(20px, env(safe-area-inset-right))
            max(48px, env(safe-area-inset-bottom))
            max(20px, env(safe-area-inset-left));
    }

    .legal-nav {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        min-height: 48px;
    }

    .back-link,
    .sibling-link {
        display: inline-flex;
        align-items: center;
        min-height: 44px;
        border-radius: var(--app-radius-md);
        font-size: var(--app-text-sm);
        font-weight: 600;
        text-decoration: none;
    }

    .back-link {
        gap: 4px;
        margin-left: -6px;
        padding-right: 8px;
        color: var(--app-text);
    }

    .sibling-link {
        padding: 0 4px;
        color: var(--color-primary);
    }

    .legal-header {
        margin: 32px 0 40px;
        padding-bottom: 28px;
        border-bottom: 1px solid var(--color-border-subtle);
    }

    h1 {
        margin: 0;
        color: var(--app-text);
        font-size: clamp(1.875rem, 7vw, 2.5rem);
        font-weight: 700;
        line-height: 1.08;
        letter-spacing: -0.035em;
        text-wrap: balance;
    }

    .legal-updated {
        margin: 10px 0 0;
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
        font-weight: 500;
    }

    .legal-summary {
        max-width: 60ch;
        margin: 20px 0 0;
        color: var(--app-text);
        font-size: var(--app-text-md);
        line-height: 1.55;
        text-wrap: pretty;
    }

    .legal-article :slotted(section + section) {
        margin-top: 36px;
    }

    .legal-article :slotted(h2) {
        margin: 0 0 10px;
        color: var(--app-text);
        font-size: var(--app-text-lg);
        font-weight: 650;
        line-height: 1.2;
        letter-spacing: var(--app-tracking-snug);
    }

    .legal-article :slotted(p),
    .legal-article :slotted(li) {
        max-width: 65ch;
        color: var(--app-text-muted);
        font-size: var(--app-text-base);
        line-height: 1.65;
        text-wrap: pretty;
    }

    .legal-article :slotted(p) {
        margin: 0 0 12px;
    }

    .legal-article :slotted(ul) {
        margin: 0 0 12px;
        padding-left: 1.25rem;
    }

    .legal-article :slotted(li + li) {
        margin-top: 6px;
    }

    .legal-article :slotted(strong) {
        color: var(--app-text);
        font-weight: 600;
    }

    .legal-article :slotted(a) {
        color: var(--color-primary);
        font-weight: 600;
        text-underline-offset: 3px;
    }
</style>
