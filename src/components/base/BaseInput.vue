<template>
    <BaseField
        :id="id"
        v-slot="{ describedBy }"
        :label="label"
        :hint="hint"
        :error="error"
    >
        <div class="input-control">
            <input
                v-bind="$attrs"
                :id="id"
                v-model="model"
                class="control"
                :class="{ 'has-suffix': $slots.suffix }"
                :aria-invalid="Boolean(error)"
                :aria-describedby="[$attrs['aria-describedby'], describedBy].filter(Boolean).join(' ') || undefined"
            >
            <slot name="suffix" />
        </div>
    </BaseField>
</template>

<script setup lang="ts">
    import BaseField from "./BaseField.vue";

    defineOptions({ inheritAttrs: false });
    defineProps<{
        id: string;
        label: string;
        hint?: string;
        error?: string;
    }>();
    const model = defineModel<string>({ required: true });
</script>

<style scoped src="./control.css"></style>

<style scoped>
    .input-control {
        position: relative;
    }

    .has-suffix {
        padding-right: 80px;
    }

    input::placeholder {
        color: var(--color-foreground-muted);
        opacity: 0.8;
    }

    input:focus {
        background: var(--color-background);
    }
</style>
