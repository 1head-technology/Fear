<template>
    <BaseSheet
        :open="open"
        :title="sheetTitle"
        title-id="new-transaction-title"
        initial-focus="#transaction-amount"
        @close="emit('close')"
    >
        <BaseForm
            :busy="busy"
            :submit-error="submitError"
            :validate="validateTransaction"
            @submit="handleSubmit"
        >
            <template #default="{ errors, clearError }">
                <div class="type-field">
                    <span id="transaction-type-label">Transaction type</span>
                    <div
                        class="type-control"
                        role="group"
                        aria-labelledby="transaction-type-label"
                    >
                        <button
                            v-for="option in transactionTypes"
                            :key="option.value"
                            type="button"
                            class="type-option"
                            :class="{ 'is-selected': form.type === option.value }"
                            :aria-pressed="form.type === option.value"
                            @click="selectType(option.value, clearError)"
                        >
                            <component
                                :is="option.icon"
                                :size="18"
                                :stroke-width="2"
                                aria-hidden="true"
                            />
                            {{ option.label }}
                        </button>
                    </div>
                </div>

                <BaseInput
                    id="transaction-amount"
                    v-model="form.amount"
                    class="amount-field"
                    label="Amount"
                    name="amount"
                    inputmode="decimal"
                    autocomplete="off"
                    :spellcheck="false"
                    required
                    placeholder="0.00"
                    :error="errors.amount"
                    @input="clearError('amount')"
                >
                    <template #suffix>
                        <span class="currency-suffix">{{ selectedAccount?.currency }}</span>
                    </template>
                </BaseInput>

                <BaseSelectInput
                    id="transaction-account"
                    v-model="form.accountId"
                    label="Account"
                    name="accountId"
                    required
                    :error="errors.accountId"
                    @change="clearError('accountId')"
                >
                    <option
                        v-for="account in accounts"
                        :key="account.id"
                        :value="account.id"
                    >
                        {{ account.name }} · {{ account.currency }}
                    </option>
                </BaseSelectInput>

                <BaseSelectInput
                    id="transaction-category"
                    v-model="form.categoryId"
                    label="Category"
                    name="categoryId"
                    required
                    :disabled="categoryUnavailable"
                    :error="errors.categoryId"
                    @change="clearError('categoryId')"
                >
                    <option value="">
                        {{ categoryPlaceholder }}
                    </option>
                    <option
                        v-for="category in matchingCategories"
                        :key="category.id"
                        :value="category.id"
                    >
                        {{ category.name }}
                    </option>
                </BaseSelectInput>

                <div
                    v-if="categoriesError"
                    class="category-status is-error"
                    role="alert"
                >
                    <p>{{ categoriesError }}</p>
                    <button
                        type="button"
                        class="retry-action"
                        @click="emit('retryCategories')"
                    >
                        Try again
                    </button>
                </div>
                <p
                    v-else-if="!categoriesLoading && matchingCategories.length === 0"
                    class="category-status"
                    role="status"
                >
                    No {{ form.type.toLowerCase() }} categories are available yet.
                </p>

                <BaseInput
                    id="transaction-date"
                    v-model="form.date"
                    label="Date"
                    name="date"
                    type="date"
                    required
                    :error="errors.date"
                    @input="clearError('date')"
                />

                <BaseInput
                    id="transaction-description"
                    v-model="form.description"
                    label="Note"
                    name="description"
                    autocomplete="off"
                    placeholder="Optional"
                />
            </template>

            <template #actions>
                <div class="sheet-actions">
                    <BaseButton
                        type="submit"
                        :disabled="busy || categoryUnavailable"
                    >
                        {{ submitLabel }}
                    </BaseButton>
                    <span
                        class="sr-only"
                        role="status"
                    >{{ busy ? `Adding ${typeName}.` : "" }}</span>
                </div>
            </template>
        </BaseForm>
    </BaseSheet>
</template>

<script setup lang="ts">
    import { computed, reactive, watch } from "vue";
    import { ArrowDownLeft, ArrowUpRight } from "@lucide/vue";
    import BaseButton from "../base/BaseButton.vue";
    import BaseForm from "../base/BaseForm.vue";
    import BaseInput from "../base/BaseInput.vue";
    import BaseSelectInput from "../base/BaseSelectInput.vue";
    import BaseSheet from "../base/BaseSheet.vue";
    import type { Account } from "../../api/accounts";
    import type { Category, CategoryType } from "../../api/categories";
    import type { RecordTransactionRequest } from "../../api/transactions";
    import {
        categoriesForType,
        isPositiveTransactionAmount,
        localDateValue,
    } from "../../utils/transactions";

    const props = defineProps<{
        open: boolean;
        busy: boolean;
        submitError: string;
        accounts: Account[];
        defaultAccountId: string;
        categories: Category[];
        categoriesLoading: boolean;
        categoriesError: string;
    }>();

    const emit = defineEmits<{
        close: [];
        retryCategories: [];
        submit: [payload: RecordTransactionRequest];
    }>();

    const transactionTypes = [
        { value: "EXPENSE" as const, label: "Expense", icon: ArrowUpRight },
        { value: "INCOME" as const, label: "Income", icon: ArrowDownLeft },
    ];
    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
    const form = reactive({
        type: "EXPENSE" as CategoryType,
        amount: "",
        accountId: "",
        categoryId: "",
        date: localDateValue(),
        description: "",
    });

    const selectedAccount = computed(() => props.accounts.find((account) => account.id === form.accountId));
    const matchingCategories = computed(() => categoriesForType(props.categories, form.type)
        .sort((first, second) => collator.compare(first.name, second.name)));
    const categoryUnavailable = computed(() => props.categoriesLoading
        || Boolean(props.categoriesError)
        || matchingCategories.value.length === 0);
    const categoryPlaceholder = computed(() => {
        if (props.categoriesLoading) {
            return "Loading categories…";
        }

        if (props.categoriesError) {
            return "Categories unavailable";
        }

        return `Choose ${form.type.toLowerCase()} category`;
    });
    const typeName = computed(() => form.type.toLowerCase());
    const sheetTitle = computed(() => `Add ${typeName.value}`);
    const submitLabel = computed(() => props.busy ? `Adding ${typeName.value}…` : sheetTitle.value);

    function resetForm(): void {
        form.type = "EXPENSE";
        form.amount = "";
        form.accountId = props.accounts.some((account) => account.id === props.defaultAccountId)
            ? props.defaultAccountId
            : props.accounts[0]?.id ?? "";
        form.categoryId = "";
        form.date = localDateValue();
        form.description = "";
    }

    function selectType(
        type: CategoryType,
        clearError: (field: string) => void,
    ): void {
        if (form.type === type) {
            return;
        }

        form.type = type;
        form.categoryId = "";
        clearError("categoryId");
    }

    function validateTransaction(): Record<string, string> {
        const selectedCategory = props.categories.find((category) => category.id === form.categoryId);

        return {
            amount: isPositiveTransactionAmount(form.amount)
                ? ""
                : "Enter an amount greater than zero, like 24.50.",
            accountId: selectedAccount.value ? "" : "Choose an account.",
            categoryId: selectedCategory?.type === form.type
                ? ""
                : `Choose an ${typeName.value} category.`,
            date: form.date ? "" : "Choose a date.",
        };
    }

    function handleSubmit(): void {
        const account = selectedAccount.value;

        if (!account) {
            return;
        }

        const payload: RecordTransactionRequest = {
            accountId: account.id,
            type: form.type,
            amount: form.amount.trim(),
            currency: account.currency,
            date: form.date,
            categoryId: form.categoryId,
            recurring: false,
        };
        const description = form.description.trim();

        if (description) {
            payload.description = description;
        }

        emit("submit", payload);
    }

    watch(() => props.open, (open) => {
        if (open) {
            resetForm();
        }
    });

    watch(() => props.accounts, () => {
        if (props.open && !selectedAccount.value) {
            form.accountId = props.accounts[0]?.id ?? "";
        }
    }, { deep: true });
</script>

<style scoped lang="scss">
    @use "../../theme/layout" as *;

    .type-field {
        display: grid;
        gap: 8px;
    }

    .type-field > span {
        font-size: 14px;
        font-weight: 500;
    }

    .type-control {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 5px;
        padding: 5px;
        border-radius: var(--app-radius-lg);
        background: var(--app-sunken);
    }

    .type-option {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        min-height: 46px;
        padding: 8px 14px;
        border: 0;
        border-radius: calc(var(--app-radius-lg) - 3px);
        background: transparent;
        color: var(--app-text-muted);
        font-weight: 600;
        transition:
            color 120ms var(--app-ease),
            background 120ms var(--app-ease),
            box-shadow 120ms var(--app-ease);
    }

    .type-option.is-selected {
        background: var(--app-card);
        color: var(--color-primary);
        box-shadow: var(--app-shadow-float);
    }

    .currency-suffix {
        position: absolute;
        top: 50%;
        right: 18px;
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
        font-weight: 650;
        pointer-events: none;
        transform: translateY(-50%);
    }

    .category-status {
        margin: -12px 0 0;
        padding: 14px 16px;
        border-radius: var(--app-radius-lg);
        background: var(--app-sunken);
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
        line-height: 1.5;
    }

    .category-status p {
        margin: 0;
    }

    .category-status.is-error {
        background: var(--color-danger-background);
        color: var(--color-danger-foreground);
    }

    .retry-action {
        min-height: 44px;
        margin: 4px 0 -8px -8px;
        padding: 0 8px;
        border: 0;
        border-radius: var(--app-radius-sm);
        background: transparent;
        color: inherit;
        font-weight: 650;
    }

    .sheet-actions {
        position: sticky;
        bottom: 0;
        margin-top: 28px;
        padding: 14px 0 calc(4px + env(safe-area-inset-bottom));
        background: var(--app-card);
    }

    :deep(.amount-field input) {
        height: 70px;
        padding-right: 76px;
        font-size: var(--app-text-2xl);
        font-weight: 650;
        font-variant-numeric: tabular-nums;
        letter-spacing: var(--app-tracking-tight);
    }

    @include reduced-motion {
        .type-option {
            transition: none;
        }
    }
</style>
