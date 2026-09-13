<template>
    <BaseSheet
        :open="open"
        title="Add transaction"
        title-id="new-transaction-title"
        @close="emit('close')"
    >
        <BaseForm
            :busy="busy"
            :submit-error="submitError"
            :validate="validateCurrentStep"
            @submit="handleFormSubmit"
        >
            <template #default="{ errors, clearError }">
                <div class="flow-progress">
                    <span class="sr-only">Step {{ currentStep }} of 2</span>
                    <span
                        v-for="step in 2"
                        :key="step"
                        class="flow-progress__segment"
                        :class="{ 'is-complete': step <= currentStep }"
                        aria-hidden="true"
                    />
                </div>

                <Transition
                    name="step"
                    mode="out-in"
                >
                    <div
                        v-if="currentStep === 1"
                        key="amount"
                        class="step-panel amount-step"
                    >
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
                    </div>

                    <div
                        v-else
                        key="details"
                        class="step-panel details-step"
                    >
                        <button
                            type="button"
                            class="back-action"
                            @click="goToAmount"
                        >
                            <ArrowLeft
                                :size="18"
                                :stroke-width="2.2"
                                aria-hidden="true"
                            />
                            Back to amount
                        </button>

                        <div class="transaction-summary">
                            <div>
                                <p>{{ typeLabel }}</p>
                                <strong>{{ formattedAmount }}</strong>
                            </div>
                        </div>

                        <div
                            v-if="form.type !== 'TRANSFER'"
                            class="selection-field"
                        >
                            <button
                                type="button"
                                class="selection-trigger category-trigger"
                                :class="{ 'has-value': selectedCategory }"
                                :disabled="categoryUnavailable"
                                :aria-invalid="Boolean(errors.categoryId)"
                                :aria-describedby="errors.categoryId ? 'transaction-category-error' : undefined"
                                :aria-label="categoryButtonLabel"
                                @click="openCategoryPicker(clearError)"
                            >
                                <span>{{ categoryValue }}</span>
                                <ChevronRight
                                    :size="19"
                                    :stroke-width="2"
                                    aria-hidden="true"
                                />
                            </button>
                            <p
                                v-if="errors.categoryId"
                                id="transaction-category-error"
                                class="field-error"
                            >
                                {{ errors.categoryId }}
                            </p>
                        </div>

                        <div
                            v-if="form.type !== 'TRANSFER' && categoriesError"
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
                            v-else-if="form.type !== 'TRANSFER' && !categoriesLoading && matchingCategories.length === 0"
                            class="category-status"
                            role="status"
                        >
                            No {{ typeName }} categories are available yet.
                        </p>

                        <div class="selection-field">
                            <button
                                type="button"
                                class="selection-trigger has-value"
                                :aria-invalid="Boolean(errors.accountId)"
                                :aria-describedby="errors.accountId ? 'transaction-account-error' : undefined"
                                @click="openAccountPicker('source', clearError)"
                            >
                                <span>
                                    <small>{{ form.type === "TRANSFER" ? "From" : "Account" }}</small>
                                    <strong>{{ selectedAccount?.name || "Choose an account" }}</strong>
                                </span>
                                <ChevronRight
                                    :size="19"
                                    :stroke-width="2"
                                    aria-hidden="true"
                                />
                            </button>
                            <p
                                v-if="errors.accountId"
                                id="transaction-account-error"
                                class="field-error"
                            >
                                {{ errors.accountId }}
                            </p>
                        </div>

                        <div
                            v-if="form.type === 'TRANSFER'"
                            class="selection-field"
                        >
                            <button
                                type="button"
                                class="selection-trigger has-value"
                                :aria-invalid="Boolean(errors.destinationAccountId)"
                                :aria-describedby="errors.destinationAccountId ? 'transaction-destination-error' : undefined"
                                @click="openAccountPicker('destination', clearError)"
                            >
                                <span>
                                    <small>To</small>
                                    <strong>{{ destinationAccount?.name || "Choose an account" }}</strong>
                                </span>
                                <ChevronRight
                                    :size="19"
                                    :stroke-width="2"
                                    aria-hidden="true"
                                />
                            </button>
                            <p
                                v-if="errors.destinationAccountId"
                                id="transaction-destination-error"
                                class="field-error"
                            >
                                {{ errors.destinationAccountId }}
                            </p>
                        </div>

                        <p
                            v-if="form.type === 'TRANSFER' && selectedAccount && compatibleDestinationAccounts.length === 0"
                            class="category-status"
                            role="status"
                        >
                            Transfers require another account in {{ selectedAccount.currency }}.
                        </p>

                        <BaseField
                            id="transaction-date"
                            v-slot="{ describedBy }"
                            label="Date"
                            :error="errors.date"
                        >
                            <span class="date-control-wrap">
                                <input
                                    id="transaction-date"
                                    v-model="form.date"
                                    class="date-control"
                                    type="date"
                                    name="date"
                                    required
                                    :aria-describedby="describedBy"
                                    :aria-invalid="Boolean(errors.date)"
                                    @input="clearError('date')"
                                >
                                <CalendarDays
                                    :size="19"
                                    :stroke-width="2"
                                    aria-hidden="true"
                                />
                            </span>
                        </BaseField>

                        <BaseField
                            id="transaction-description"
                            v-slot="{ describedBy }"
                            label="Note · Optional"
                        >
                            <textarea
                                id="transaction-description"
                                v-model="form.description"
                                class="note-control"
                                name="description"
                                autocomplete="off"
                                placeholder="What was this for?"
                                :aria-describedby="describedBy"
                                @focus="revealNote"
                            />
                        </BaseField>
                    </div>
                </Transition>
            </template>

            <template #actions>
                <div class="sheet-actions">
                    <BaseButton
                        type="submit"
                        :disabled="busy || (currentStep === 2 && categoryUnavailable)"
                    >
                        {{ actionLabel }}
                    </BaseButton>
                    <span
                        class="sr-only"
                        role="status"
                    >{{ busy ? `Adding ${typeName}.` : "" }}</span>
                </div>
            </template>
        </BaseForm>

        <TransactionCategoryPicker
            :open="categoryPickerOpen"
            :type="form.type === 'TRANSFER' ? 'EXPENSE' : form.type"
            :categories="categories"
            :selected-category-id="form.categoryId"
            @close="categoryPickerOpen = false"
            @select="selectCategory"
        />

        <TransactionAccountPicker
            :open="accountPickerOpen"
            :accounts="pickerAccounts"
            :selected-account-id="accountPickerTarget === 'destination' ? form.destinationAccountId : form.accountId"
            @close="accountPickerOpen = false"
            @select="selectAccount"
        />
    </BaseSheet>
</template>

<script setup lang="ts">
    import { computed, nextTick, reactive, ref, watch } from "vue";
    import {
        ArrowDownLeft,
        ArrowLeft,
        ArrowLeftRight,
        ArrowUpRight,
        CalendarDays,
        ChevronRight,
    } from "@lucide/vue";
    import type { Account } from "../../api/accounts";
    import type { Category, CategoryType } from "../../api/categories";
    import type {
        RecordTransactionRequest,
        RecordTransferRequest,
        TransactionEntryRequest,
    } from "../../api/transactions";
    import { formatMoney } from "../../utils/money";
    import {
        isPositiveTransactionAmount,
        localDateValue,
        searchTransactionCategories,
    } from "../../utils/transactions";
    import BaseButton from "../base/BaseButton.vue";
    import BaseField from "../base/BaseField.vue";
    import BaseForm from "../base/BaseForm.vue";
    import BaseInput from "../base/BaseInput.vue";
    import BaseSheet from "../base/BaseSheet.vue";
    import TransactionAccountPicker from "./TransactionAccountPicker.vue";
    import TransactionCategoryPicker from "./TransactionCategoryPicker.vue";

    type FlowStep = 1 | 2;
    type EntryType = CategoryType | "TRANSFER";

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
        submit: [payload: TransactionEntryRequest];
    }>();

    const transactionTypes = [
        { value: "EXPENSE" as const, label: "Expense", icon: ArrowUpRight },
        { value: "INCOME" as const, label: "Income", icon: ArrowDownLeft },
        { value: "TRANSFER" as const, label: "Transfer", icon: ArrowLeftRight },
    ];
    const currentStep = ref<FlowStep>(1);
    const accountPickerOpen = ref(false);
    const accountPickerTarget = ref<"source" | "destination">("source");
    const categoryPickerOpen = ref(false);
    const form = reactive({
        type: "EXPENSE" as EntryType,
        amount: "",
        accountId: "",
        destinationAccountId: "",
        categoryId: "",
        date: localDateValue(),
        description: "",
    });

    const selectedAccount = computed(() => props.accounts.find((account) => account.id === form.accountId));
    const destinationAccount = computed(() => props.accounts
        .find((account) => account.id === form.destinationAccountId));
    const compatibleDestinationAccounts = computed(() => props.accounts.filter((account) => account.id !== form.accountId
        && account.currency === selectedAccount.value?.currency));
    const pickerAccounts = computed(() => accountPickerTarget.value === "destination"
        ? compatibleDestinationAccounts.value
        : props.accounts);
    const matchingCategories = computed(() => form.type === "TRANSFER"
        ? []
        : searchTransactionCategories(props.categories, form.type, ""));
    const selectedCategory = computed(() => matchingCategories.value
        .find((category) => category.id === form.categoryId));
    const categoryUnavailable = computed(() => form.type !== "TRANSFER" && (
        props.categoriesLoading
        || Boolean(props.categoriesError)
        || matchingCategories.value.length === 0
    ));
    const typeName = computed(() => form.type.toLowerCase());
    const typeLabel = computed(() => {
        if (form.type === "TRANSFER") {
            return "Transfer";
        }

        return form.type === "EXPENSE" ? "Expense" : "Income";
    });
    const actionLabel = computed(() => {
        if (currentStep.value === 1) {
            return "Continue";
        }

        return props.busy ? `Adding ${typeName.value}…` : `Add ${typeName.value}`;
    });
    const categoryValue = computed(() => {
        if (props.categoriesLoading) {
            return "Loading categories…";
        }

        if (props.categoriesError) {
            return "Categories unavailable";
        }

        if (matchingCategories.value.length === 0) {
            return `No ${typeName.value} categories available`;
        }

        return selectedCategory.value?.name ?? "Choose a category";
    });
    const categoryButtonLabel = computed(() => selectedCategory.value
        ? `Category: ${selectedCategory.value.name}. Change category`
        : categoryValue.value);
    const formattedAmount = computed(() => {
        if (!selectedAccount.value || !isPositiveTransactionAmount(form.amount)) {
            return form.amount;
        }

        return formatMoney(form.amount.trim(), selectedAccount.value.currency);
    });
    function resetForm(): void {
        currentStep.value = 1;
        accountPickerOpen.value = false;
        accountPickerTarget.value = "source";
        categoryPickerOpen.value = false;
        form.type = "EXPENSE";
        form.amount = "";
        form.accountId = props.accounts.some((account) => account.id === props.defaultAccountId)
            ? props.defaultAccountId
            : props.accounts[0]?.id ?? "";
        form.destinationAccountId = "";
        form.categoryId = "";
        form.date = localDateValue();
        form.description = "";
    }

    function selectType(
        type: EntryType,
        clearError: (field: string) => void,
    ): void {
        if (form.type === type) {
            return;
        }

        form.type = type;
        form.categoryId = "";
        form.destinationAccountId = "";
        clearError("categoryId");
    }

    function validateCurrentStep(): Record<string, string> {
        if (currentStep.value === 1) {
            return {
                amount: isPositiveTransactionAmount(form.amount)
                    ? ""
                    : "Enter an amount greater than zero, like 24.50.",
            };
        }

        const categoryMatchesType = form.type === "TRANSFER" || selectedCategory.value?.type === form.type;

        return {
            accountId: selectedAccount.value ? "" : "Choose an account.",
            categoryId: categoryMatchesType ? "" : `Choose an ${typeName.value} category.`,
            destinationAccountId: form.type !== "TRANSFER" || destinationAccount.value
                ? ""
                : "Choose a different account with the same currency.",
            date: form.date ? "" : "Choose a date.",
        };
    }

    function handleFormSubmit(): void {
        if (currentStep.value === 1) {
            currentStep.value = 2;
            void nextTick(() => {
                document.querySelector<HTMLElement>(".back-action")?.focus();
            });
            return;
        }

        submitTransaction();
    }

    function submitTransaction(): void {
        const account = selectedAccount.value;

        if (!account) {
            return;
        }

        if (form.type === "TRANSFER") {
            const destination = destinationAccount.value;

            if (!destination) {
                return;
            }

            const payload: RecordTransferRequest = {
                sourceAccountId: account.id,
                destinationAccountId: destination.id,
                amount: form.amount.trim(),
                currency: account.currency,
                date: form.date,
            };
            const description = form.description.trim();

            if (description) {
                payload.description = description;
            }

            emit("submit", payload);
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

    function goToAmount(): void {
        currentStep.value = 1;
        void nextTick(() => {
            document.querySelector<HTMLInputElement>("#transaction-amount")?.focus();
        });
    }

    function openCategoryPicker(clearError: (field: string) => void): void {
        clearError("categoryId");
        categoryPickerOpen.value = true;
    }

    function selectCategory(categoryId: string): void {
        form.categoryId = categoryId;
        categoryPickerOpen.value = false;
    }

    function openAccountPicker(
        target: "source" | "destination",
        clearError: (field: string) => void,
    ): void {
        accountPickerTarget.value = target;
        clearError(target === "source" ? "accountId" : "destinationAccountId");
        accountPickerOpen.value = true;
    }

    function selectAccount(accountId: string): void {
        if (accountPickerTarget.value === "destination") {
            form.destinationAccountId = accountId;
        }
        else {
            form.accountId = accountId;

            if (!compatibleDestinationAccounts.value.some((account) => account.id === form.destinationAccountId)) {
                form.destinationAccountId = "";
            }
        }

        accountPickerOpen.value = false;
    }

    function revealNote(event: FocusEvent): void {
        const textarea = event.currentTarget;

        if (textarea instanceof HTMLTextAreaElement) {
            textarea.scrollIntoView({ block: "center" });
        }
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

    .flow-progress {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 6px;
        margin-bottom: 26px;
    }

    .flow-progress__segment {
        height: 4px;
        border-radius: 999px;
        background: var(--app-sunken);
        transition: background 160ms var(--app-ease);
    }

    .flow-progress__segment.is-complete {
        background: var(--color-primary);
    }

    .step-panel {
        display: grid;
        gap: 24px;
    }

    .details-step {
        padding-bottom: 82px;
    }

    .type-field,
    .selection-field {
        display: grid;
        gap: 8px;
    }

    .type-field > span {
        font-size: 14px;
        font-weight: 500;
    }

    .type-control {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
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

    .back-action {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        width: fit-content;
        min-height: 44px;
        margin: -12px 0 -10px -10px;
        padding: 0 10px;
        border: 0;
        border-radius: var(--app-radius-md);
        background: transparent;
        color: var(--color-primary);
        font-weight: 650;
    }

    .transaction-summary {
        display: flex;
        align-items: center;
        gap: 18px;
        padding: 16px;
        border-radius: var(--app-radius-xl);
        background: var(--app-sunken);
    }

    .transaction-summary div {
        min-width: 0;
    }

    .transaction-summary p,
    .transaction-summary strong {
        display: block;
        margin: 0;
    }

    .transaction-summary p {
        margin-bottom: 2px;
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
    }

    .transaction-summary strong {
        font-size: var(--app-text-xl);
        font-variant-numeric: tabular-nums;
        letter-spacing: var(--app-tracking-tight);
        overflow-wrap: anywhere;
    }

    .selection-trigger {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        width: 100%;
        min-height: 58px;
        padding: 13px 16px;
        border: 0;
        border-radius: var(--app-radius-lg);
        background: var(--app-sunken);
        color: var(--app-text-muted);
        font: inherit;
        font-weight: 600;
        text-align: left;
    }

    .selection-trigger.has-value {
        color: var(--app-text);
    }

    .selection-trigger > span {
        display: grid;
        min-width: 0;
        gap: 3px;
    }

    .selection-trigger small {
        color: var(--app-text-muted);
        font-size: 12px;
        font-weight: 500;
    }

    .selection-trigger strong {
        overflow: hidden;
        color: var(--app-text);
        font-size: var(--app-text-sm);
        font-weight: 650;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .selection-trigger svg {
        flex: 0 0 auto;
        color: var(--app-text-muted);
    }

    .selection-trigger:disabled {
        cursor: not-allowed;
        opacity: 0.7;
    }

    .selection-trigger[aria-invalid="true"] {
        box-shadow: inset 0 0 0 1px var(--color-danger-foreground);
    }

    .field-error {
        margin: 0;
        color: var(--color-danger-foreground);
        font-size: 12px;
        line-height: 1.5;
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

    .date-control-wrap {
        position: relative;
        display: flex;
        align-items: center;
    }

    .date-control {
        width: 100%;
        min-height: 58px;
        padding: 0 48px 0 16px;
        border: 0;
        border-radius: var(--app-radius-lg);
        background: var(--app-sunken);
        color: var(--app-text);
        font: inherit;
        font-variant-numeric: tabular-nums;
    }

    .date-control-wrap svg {
        position: absolute;
        right: 16px;
        color: var(--app-text-muted);
        pointer-events: none;
    }

    .date-control:focus-visible {
        outline: 2px solid var(--color-primary);
        outline-offset: 2px;
    }

    .date-control[aria-invalid="true"] {
        outline-color: var(--color-danger-foreground);
    }

    .note-control {
        width: 100%;
        min-width: 0;
        min-height: 112px;
        padding: 15px 18px;
        resize: vertical;
        border: 1px solid transparent;
        border-radius: var(--app-radius-lg);
        background: var(--app-sunken);
        color: var(--app-text);
        font: inherit;
        line-height: 1.5;
        scroll-margin-block: 110px;
        transition: background 120ms var(--app-ease), border-color 120ms var(--app-ease);
    }

    .note-control::placeholder {
        color: var(--app-text-muted);
    }

    .note-control:focus {
        background: var(--app-card);
    }

    .sheet-actions {
        position: sticky;
        bottom: 0;
        margin-top: 28px;
        padding: 14px 0 calc(4px + env(safe-area-inset-bottom));
        background: var(--app-card);
    }

    :deep(.amount-field input) {
        height: 76px;
        padding-right: 76px;
        font-size: clamp(2rem, 9vw, 2.5rem);
        font-weight: 650;
        font-variant-numeric: tabular-nums;
        letter-spacing: var(--app-tracking-tight);
    }

    .step-enter-active,
    .step-leave-active {
        transition: opacity 120ms var(--app-ease), transform 140ms var(--app-ease);
    }

    .step-enter-from {
        opacity: 0;
        transform: translateX(12px);
    }

    .step-leave-to {
        opacity: 0;
        transform: translateX(-8px);
    }

    @include reduced-motion {
        .flow-progress__segment,
        .type-option,
        .note-control,
        .step-enter-active,
        .step-leave-active {
            transition: none;
        }

        .step-enter-from,
        .step-leave-to {
            transform: none;
        }
    }
</style>
