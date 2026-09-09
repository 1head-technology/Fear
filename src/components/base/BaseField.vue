<template>
    <div class="field">
        <label :for="id">{{ label }}</label>
        <slot :described-by="error ? `${id}-error` : hint ? `${id}-hint` : undefined" />
        <p
            v-if="error || hint"
            :id="error ? `${id}-error` : `${id}-hint`"
            class="hint"
            :class="{ 'field-error': error }"
        >
            {{ error || hint }}
        </p>
    </div>
</template>

<script setup lang="ts">
    defineProps<{
        id: string;
        label: string;
        hint?: string;
        error?: string;
    }>();
</script>

<style scoped>
    .field {
        display: grid;
        gap: 8px;
    }

    label {
        font-size: 14px;
        font-weight: 500;
    }

    .hint {
        margin: 0;
        color: var(--color-foreground-muted);
        font-size: 12px;
        line-height: 1.5;
    }

    .field-error {
        color: var(--color-danger-foreground);
    }
</style>
