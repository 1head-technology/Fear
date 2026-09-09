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

<template>
    <BaseField
        :id="id"
        v-slot="{ describedBy }"
        :label="label"
        :hint="hint"
        :error="error"
    >
        <select
            v-bind="$attrs"
            :id="id"
            v-model="model"
            class="control"
            :aria-invalid="Boolean(error)"
            :aria-describedby="[$attrs['aria-describedby'], describedBy].filter(Boolean).join(' ') || undefined"
        >
            <slot />
        </select>
    </BaseField>
</template>

<style scoped src="./control.css"></style>
