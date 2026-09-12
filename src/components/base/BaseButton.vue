<template>
    <button
        class="base-button"
        :class="[
            `base-button--${variant}`,
            `base-button--${size}`,
        ]"
        :type="type"
    >
        <span class="base-button__content">
            <slot />
        </span>
    </button>
</template>

<script setup lang="ts">
    withDefaults(defineProps<{
        type?: "button" | "submit" | "reset";
        variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
        size?: "small" | "medium" | "large";
    }>(), {
        type: "button",
        variant: "primary",
        size: "medium",
    });
</script>

<style scoped lang="scss">
    @use "../../theme/layout" as *;

    .base-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;

        width: 100%;
        border: 1px solid transparent;
        font-weight: 600;
        transition:
            background-color 120ms var(--app-ease),
            border-color 120ms var(--app-ease),
            color 120ms var(--app-ease);
    }

    .base-button__content {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--app-space-2);
    }

    .base-button--small {
        min-height: 44px;
        padding: 10px 14px;
        border-radius: var(--app-radius-md);
        font-size: var(--app-text-sm);
    }

    .base-button--medium {
        min-height: 54px;
        padding: 14px 20px;
        border-radius: var(--app-radius-lg);
        font-size: var(--app-text-base);
    }

    .base-button--large {
        min-height: 62px;
        padding: 16px 24px;
        border-radius: var(--app-radius-xl);
        font-size: var(--app-text-md);
    }

    .base-button--primary {
        background: var(--color-primary);
        color: var(--color-on-primary);
    }

    .base-button--primary:hover:not(:disabled) {
        background: var(--color-primary-hover);
    }

    .base-button--primary:active:not(:disabled) {
        background: var(--color-primary-hover);
    }

    .base-button--secondary {
        background: var(--app-sunken);
        color: var(--app-text);
    }

    .base-button--secondary:hover:not(:disabled) {
        background: var(--app-skeleton);
    }

    .base-button--secondary:active:not(:disabled) {
        background: var(--app-skeleton);
    }

    .base-button--outline {
        border-color: var(--color-border-subtle);
        background: color-mix(in oklch, var(--color-surface) 78%, transparent);
        color: var(--color-foreground);
    }

    .base-button--outline:hover:not(:disabled) {
        background: var(--color-surface-raised);
    }

    .base-button--outline:active:not(:disabled) {
        background: var(--color-surface-raised);
    }

    .base-button--ghost {
        background: transparent;
        color: var(--app-text);
    }

    .base-button--ghost:hover:not(:disabled) {
        background: var(--app-sunken);
    }

    .base-button--ghost:active:not(:disabled) {
        background: var(--app-sunken);
    }

    .base-button--danger {
        background: var(--color-danger-background);
        color: var(--color-danger-foreground);
    }

    .base-button--danger:hover:not(:disabled) {
        background: color-mix(
            in oklch,
            var(--color-danger-background) 88%,
            var(--color-danger-foreground)
        );
    }

    .base-button--danger:active:not(:disabled) {
        background: color-mix(
            in oklch,
            var(--color-danger-background) 82%,
            var(--color-danger-foreground)
        );
    }

    .base-button:disabled {
        cursor: not-allowed;
        opacity: 0.7;
    }

    @include reduced-motion {
        .base-button {
            transition: none;
        }
    }
</style>
