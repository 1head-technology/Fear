<template>
    <BaseSheet
        :open="open"
        title="Filter activity"
        title-id="activity-filter-title"
        @close="emit('close')"
    >
        <BaseForm
            :validate="validate"
            @submit="apply"
        >
            <template #default="{ errors, clearError }">
                <BaseSelectInput
                    id="activity-filter-account"
                    v-model="draft.accountId"
                    label="Account"
                    name="accountId"
                >
                    <option value="">
                        All accounts
                    </option>
                    <option
                        v-for="account in accounts"
                        :key="account.id"
                        :value="account.id"
                    >
                        {{ account.name }} · {{ account.currency }}
                    </option>
                </BaseSelectInput>

                <BaseSelectInput
                    id="activity-filter-kind"
                    v-model="draft.kind"
                    label="Transaction type"
                    name="kind"
                >
                    <option value="">
                        All types
                    </option>
                    <option value="expense">
                        Expenses
                    </option>
                    <option value="income">
                        Income
                    </option>
                    <option value="transfer">
                        Transfers
                    </option>
                </BaseSelectInput>

                <div class="date-fields">
                    <BaseField
                        id="activity-filter-from"
                        v-slot="{ describedBy }"
                        label="From"
                        :error="errors.from"
                    >
                        <input
                            id="activity-filter-from"
                            v-model="draft.from"
                            class="date-control"
                            type="date"
                            name="from"
                            :aria-describedby="describedBy"
                            :aria-invalid="Boolean(errors.from)"
                            @input="clearError('from')"
                        >
                    </BaseField>
                    <BaseField
                        id="activity-filter-to"
                        v-slot="{ describedBy }"
                        label="To"
                        :error="errors.to"
                    >
                        <input
                            id="activity-filter-to"
                            v-model="draft.to"
                            class="date-control"
                            type="date"
                            name="to"
                            :aria-describedby="describedBy"
                            :aria-invalid="Boolean(errors.to)"
                            @input="clearError('to')"
                        >
                    </BaseField>
                </div>
            </template>

            <template #actions>
                <div class="filter-actions">
                    <BaseButton type="submit">
                        Apply filters
                    </BaseButton>
                    <BaseButton
                        type="button"
                        variant="ghost"
                        @click="clear"
                    >
                        Clear filters
                    </BaseButton>
                </div>
            </template>
        </BaseForm>
    </BaseSheet>
</template>

<script setup lang="ts">
    import { reactive, watch } from "vue";
    import type { Account } from "../../api/accounts";
    import type { ActivityFilters, ActivityKind } from "../../utils/activity";
    import BaseButton from "../base/BaseButton.vue";
    import BaseField from "../base/BaseField.vue";
    import BaseForm from "../base/BaseForm.vue";
    import BaseSelectInput from "../base/BaseSelectInput.vue";
    import BaseSheet from "../base/BaseSheet.vue";

    const props = defineProps<{
        open: boolean;
        filters: ActivityFilters;
        accounts: readonly Account[];
    }>();

    const emit = defineEmits<{
        close: [];
        apply: [filters: ActivityFilters];
    }>();

    const draft = reactive({
        accountId: "",
        kind: "" as ActivityKind | "",
        from: "",
        to: "",
    });

    function resetDraft(): void {
        draft.accountId = props.filters.accountId ?? "";
        draft.kind = props.filters.kind ?? "";
        draft.from = props.filters.from ?? "";
        draft.to = props.filters.to ?? "";
    }

    function validate(): Record<string, string> {
        const message = draft.from && draft.to && draft.from > draft.to
            ? "The start date must be on or before the end date."
            : "";

        return { from: message, to: message };
    }

    function apply(): void {
        emit("apply", {
            accountId: draft.accountId || undefined,
            kind: draft.kind || undefined,
            from: draft.from || undefined,
            to: draft.to || undefined,
        });
    }

    function clear(): void {
        emit("apply", {});
    }

    watch(() => props.open, (open) => {
        if (open) {
            resetDraft();
        }
    });
</script>

<style scoped>
    .date-fields {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
    }

    .date-control {
        width: 100%;
        min-height: 54px;
        padding: 0 14px;
        border: 0;
        border-radius: var(--app-radius-lg);
        background: var(--app-sunken);
        color: var(--app-text);
        font: inherit;
        font-variant-numeric: tabular-nums;
    }

    .date-control:focus-visible {
        outline: 2px solid var(--color-primary);
        outline-offset: 2px;
    }

    .date-control[aria-invalid="true"] {
        outline: 2px solid var(--color-danger-foreground);
    }

    .filter-actions {
        display: grid;
        gap: 8px;
        margin-top: 24px;
    }
</style>
