<script setup lang="ts">
    import { ref } from "vue";
    import { Eye, EyeOff } from "@lucide/vue";
    import BaseInput from "./BaseInput.vue";

    defineOptions({ inheritAttrs: false });
    defineProps<{
        id: string;
        label: string;
        hint?: string;
        error?: string;
        disabled?: boolean;
    }>();
    const model = defineModel<string>({ required: true });
    const showPassword = ref(false);
</script>

<template>
    <BaseInput
        v-bind="$attrs"
        :id="id"
        v-model="model"
        :label="label"
        :hint="hint"
        :error="error"
        :disabled="disabled"
        :type="showPassword ? 'text' : 'password'"
    >
        <template #suffix>
            <button
                class="password-toggle"
                type="button"
                :disabled="disabled"
                :aria-pressed="showPassword"
                :aria-label="showPassword ? 'Hide password' : 'Show password'"
                :aria-controls="id"
                @click="showPassword = !showPassword"
            >
                <component
                    :is="showPassword ? EyeOff : Eye"
                    :size="20"
                    :stroke-width="2"
                    aria-hidden="true"
                />
            </button>
        </template>
    </BaseInput>
</template>

<style scoped>
    .password-toggle {
        position: absolute;
        top: 6px;
        right: 6px;
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        padding: 0;
        border: 0;
        border-radius: 12px;
        background: transparent;
        color: var(--color-primary);
    }

    .password-toggle:hover {
        background: var(--color-surface-raised);
    }

    .password-toggle:disabled {
        cursor: wait;
        opacity: 0.7;
    }
</style>
