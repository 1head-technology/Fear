<template>
    <button
        class="base-button"
        :type="type"
    >
        <slot />
    </button>
</template>

<script setup lang="ts">
    withDefaults(defineProps<{
        type?: "button" | "submit" | "reset";
    }>(), {
        type: "button",
    });
</script>

<style scoped lang="scss">
    @use "../../theme/layout" as *;

    .base-button {
        width: 100%;
        min-height: 54px;
        padding: 14px 20px;
        border: 0;
        border-radius: 14px;
        background: var(--color-primary);
        color: var(--color-on-primary);
        font-size: 16px;
        font-weight: 600;
        transition: background 120ms ease;
    }

    .base-button:hover:not(:disabled) {
        background: var(--color-primary-hover);
    }

    .base-button:disabled {
        cursor: wait;
        opacity: 0.7;
    }

    @include reduced-motion {
        .base-button {
            transition: none;
        }
    }
</style>
