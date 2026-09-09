<template>
    <form
        ref="formElement"
        novalidate
        :aria-busy="busy"
        @submit.prevent="handleSubmit"
    >
        <fieldset :disabled="busy">
            <slot
                :errors="errors"
                :clear-error="clearError"
            />
        </fieldset>

        <p
            v-if="submitError"
            class="submit-error"
            role="alert"
        >
            {{ submitError }}
        </p>

        <slot name="actions" />
    </form>
</template>

<script setup lang="ts">
    import { nextTick, reactive, useTemplateRef } from "vue";

    type ValidationErrors = Record<string, string>;

    const props = defineProps<{
        busy?: boolean;
        submitError?: string;
        validate: (form: HTMLFormElement) => ValidationErrors | Promise<ValidationErrors>;
    }>();

    const emit = defineEmits<{
        submit: [form: HTMLFormElement];
    }>();

    defineSlots<{
        default(props: {
            errors: Readonly<ValidationErrors>;
            clearError: (field: string) => void;
        }): unknown;
        actions(): unknown;
    }>();

    const formElement = useTemplateRef<HTMLFormElement>("formElement");
    const errors = reactive<ValidationErrors>({});

    function clearError(field: string): void {
        delete errors[field];
    }

    function clearErrors(): void {
        Object.keys(errors).forEach((field) => {
            clearError(field);
        });
    }

    async function focusFirstInvalidField(): Promise<void> {
        await nextTick();
        formElement.value?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
    }

    async function handleSubmit(): Promise<void> {
        if (props.busy || !formElement.value) {
            return;
        }

        clearErrors();
        Object.assign(errors, await props.validate(formElement.value));

        if (Object.values(errors).some(Boolean)) {
            await focusFirstInvalidField();
            return;
        }

        emit("submit", formElement.value);
    }

    defineExpose({ clearErrors });
</script>

<style scoped>
    fieldset {
        display: grid;
        gap: 24px;
        min-width: 0;
        margin: 0;
        padding: 0;
        border: 0;
    }

    fieldset:disabled {
        cursor: wait;
        opacity: 0.7;
    }

    .submit-error {
        margin: 24px 0 0;
        padding: 16px;
        border-radius: 16px;
        background: var(--color-danger-background);
        color: var(--color-danger-foreground);
        font-size: 14px;
        line-height: 1.5;
        overflow-wrap: anywhere;
    }
</style>
