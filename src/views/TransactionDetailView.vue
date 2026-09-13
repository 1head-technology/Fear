<template>
    <section
        class="app-page detail-page"
        aria-labelledby="activity-title"
    >
        <div
            v-if="isLoading"
            class="detail-notice"
            role="status"
        >
            Loading transaction…
        </div>
        <div
            v-else-if="loadError"
            class="detail-notice"
        >
            <p role="alert">
                {{ loadError }}
            </p>
            <BaseButton @click="load">
                Try again
            </BaseButton>
        </div>
        <div
            v-else-if="!selectedTransaction"
            class="detail-notice"
        >
            <h1 id="activity-title">
                Transaction not found
            </h1>
            <p>This transaction may have been deleted or is no longer available.</p>
            <RouterLink
                class="text-action"
                :to="{ name: 'transactions', query: returnQuery }"
            >
                Return to activity
            </RouterLink>
        </div>
        <template v-else>
            <header class="detail-header">
                <div>
                    <p>{{ transactionTypeLabel(selectedTransaction) }}</p>
                    <h1 id="activity-title">
                        {{ detailAmount }}
                    </h1>
                </div>
                <span
                    class="detail-icon"
                    aria-hidden="true"
                >
                    <component
                        :is="detailIcon"
                        :size="24"
                        :stroke-width="1.9"
                    />
                </span>
            </header>

            <BaseForm
                v-if="isEditing"
                class="edit-card"
                :busy="isMutating"
                :submit-error="mutationError"
                :validate="validateEdit"
                @submit="saveEdit"
            >
                <template #default="{ errors, clearError }">
                    <BaseInput
                        id="edit-transaction-amount"
                        v-model="editForm.amount"
                        label="Amount"
                        name="amount"
                        inputmode="decimal"
                        autocomplete="off"
                        required
                        :error="errors.amount"
                        @input="clearError('amount')"
                    >
                        <template #suffix>
                            <span class="currency-suffix">{{ selectedTransaction.currency }}</span>
                        </template>
                    </BaseInput>
                    <BaseSelectInput
                        id="edit-transaction-category"
                        v-model="editForm.categoryId"
                        label="Category"
                        name="categoryId"
                        required
                        :error="errors.categoryId"
                        @change="clearError('categoryId')"
                    >
                        <option value="">
                            Choose a category
                        </option>
                        <option
                            v-for="category in editableCategories"
                            :key="category.id"
                            :value="category.id"
                        >
                            {{ category.name }}
                        </option>
                    </BaseSelectInput>
                    <BaseField
                        id="edit-transaction-date"
                        v-slot="{ describedBy }"
                        label="Date"
                        :error="errors.date"
                    >
                        <input
                            id="edit-transaction-date"
                            v-model="editForm.date"
                            class="date-control"
                            type="date"
                            name="date"
                            required
                            :aria-describedby="describedBy"
                            :aria-invalid="Boolean(errors.date)"
                            @input="clearError('date')"
                        >
                    </BaseField>
                    <BaseField
                        id="edit-transaction-description"
                        v-slot="{ describedBy }"
                        label="Note · Optional"
                    >
                        <textarea
                            id="edit-transaction-description"
                            v-model="editForm.description"
                            class="note-control"
                            name="description"
                            autocomplete="off"
                            placeholder="What was this for?"
                            :aria-describedby="describedBy"
                        />
                    </BaseField>
                </template>
                <template #actions>
                    <div class="form-actions">
                        <BaseButton type="submit">
                            {{ isMutating ? "Saving…" : "Save changes" }}
                        </BaseButton>
                        <BaseButton
                            type="button"
                            variant="ghost"
                            :disabled="isMutating"
                            @click="cancelEdit"
                        >
                            Cancel
                        </BaseButton>
                    </div>
                </template>
            </BaseForm>

            <template v-else>
                <dl class="detail-card">
                    <div>
                        <dt>Description</dt>
                        <dd>{{ detailTitle }}</dd>
                    </div>
                    <div v-if="isTransfer">
                        <dt>From</dt>
                        <dd>{{ transferSource?.name ?? "Account unavailable" }}</dd>
                    </div>
                    <div v-if="isTransfer">
                        <dt>To</dt>
                        <dd>{{ transferDestination?.name ?? "Account unavailable" }}</dd>
                    </div>
                    <div v-else>
                        <dt>Account</dt>
                        <dd>{{ selectedAccount?.name ?? "Account unavailable" }}</dd>
                    </div>
                    <div v-if="!isTransfer">
                        <dt>Category</dt>
                        <dd>{{ selectedCategory?.name ?? "Category unavailable" }}</dd>
                    </div>
                    <div>
                        <dt>Date</dt>
                        <dd><time :datetime="selectedTransaction.date">{{ formatLongDate(selectedTransaction.date) }}</time></dd>
                    </div>
                    <div>
                        <dt>Currency</dt>
                        <dd>{{ selectedTransaction.currency }}</dd>
                    </div>
                    <div>
                        <dt>Note</dt>
                        <dd>{{ selectedTransaction.description?.trim() || "No note" }}</dd>
                    </div>
                </dl>
                <p
                    v-if="isTransfer"
                    class="transfer-guidance"
                >
                    Transfers can’t be edited. Delete this transfer and add a new one instead.
                </p>
                <div class="detail-actions">
                    <BaseButton
                        v-if="!isTransfer"
                        variant="secondary"
                        @click="startEdit"
                    >
                        <Pencil
                            :size="18"
                            aria-hidden="true"
                        />
                        Edit transaction
                    </BaseButton>
                    <BaseButton
                        variant="danger"
                        @click="openDeleteConfirmation"
                    >
                        <Trash2
                            :size="18"
                            aria-hidden="true"
                        />
                        {{ isTransfer ? "Delete transfer" : "Delete transaction" }}
                    </BaseButton>
                </div>
            </template>
        </template>

        <p
            class="sr-only"
            role="status"
            aria-live="polite"
        >
            {{ activityStatus }}
        </p>

        <TransactionDeleteSheet
            :open="isDeleteSheetOpen"
            :is-transfer="isTransfer"
            :busy="isMutating"
            :error="mutationError"
            @close="isDeleteSheetOpen = false"
            @confirm="deleteTransaction"
        />
    </section>
</template>

<script setup lang="ts">
    import { computed, onMounted, onScopeDispose, reactive, ref, watch } from "vue";
    import { RouterLink, useRoute, useRouter } from "vue-router";
    import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Pencil, Trash2 } from "@lucide/vue";
    import { transactionsApi, type UpdateTransactionRequest } from "../api/transactions";
    import BaseButton from "../components/base/BaseButton.vue";
    import BaseField from "../components/base/BaseField.vue";
    import BaseForm from "../components/base/BaseForm.vue";
    import BaseInput from "../components/base/BaseInput.vue";
    import BaseSelectInput from "../components/base/BaseSelectInput.vue";
    import TransactionDeleteSheet from "../components/transactions/TransactionDeleteSheet.vue";
    import { describeActivityError, useActivityData } from "../composables/useActivityData";
    import {
        filtersToQuery,
        isIncomingTransaction,
        mergeTransactions,
        parseActivityFilters,
        removeTransactionOperation,
        transactionTitle,
        transactionTypeLabel,
    } from "../utils/activity";
    import { formatMoney } from "../utils/money";
    import { formatLongDate, isPositiveTransactionAmount } from "../utils/transactions";

    const route = useRoute();
    const router = useRouter();
    const { transactions, accounts, categories, isLoading, loadError, load } = useActivityData();
    const activityStatus = ref("");
    const isDeleteSheetOpen = ref(false);
    const isEditing = ref(false);
    const isMutating = ref(false);
    const mutationError = ref("");
    const editForm = reactive({ amount: "", categoryId: "", date: "", description: "" });
    let mutationController: AbortController | undefined;

    // The list's filters travel along in the query so leaving the detail restores them.
    const returnQuery = computed(() => filtersToQuery(parseActivityFilters(route.query)));
    const transactionId = computed(() => typeof route.params.transactionId === "string"
        ? route.params.transactionId
        : "");
    const selectedTransaction = computed(() => transactions.value
        .find((transaction) => transaction.id === transactionId.value));
    const linkedTransaction = computed(() => transactions.value
        .find((transaction) => transaction.id === selectedTransaction.value?.linkedTransactionId));
    const selectedAccount = computed(() => accounts.value
        .find((account) => account.id === selectedTransaction.value?.accountId));
    const selectedCategory = computed(() => categories.value
        .find((category) => category.id === selectedTransaction.value?.categoryId));
    const isTransfer = computed(() => Boolean(selectedTransaction.value?.type.startsWith("TRANSFER")));
    const transferSource = computed(() => selectedTransaction.value?.type === "TRANSFER_OUT"
        ? selectedAccount.value
        : accounts.value.find((account) => account.id === linkedTransaction.value?.accountId));
    const transferDestination = computed(() => selectedTransaction.value?.type === "TRANSFER_IN"
        ? selectedAccount.value
        : accounts.value.find((account) => account.id === linkedTransaction.value?.accountId));
    const editableCategories = computed(() => categories.value.filter((category) => {
        return selectedTransaction.value ? category.type === selectedTransaction.value.type : false;
    }));
    const detailTitle = computed(() => selectedTransaction.value
        ? transactionTitle(selectedTransaction.value, categories.value, accounts.value, linkedTransaction.value)
        : "");
    const detailAmount = computed(() => {
        const transaction = selectedTransaction.value;

        if (!transaction) {
            return "";
        }

        const amount = isIncomingTransaction(transaction) ? transaction.amount : `-${transaction.amount}`;
        return formatMoney(amount, transaction.currency, { signDisplay: "always" });
    });
    const detailIcon = computed(() => {
        if (isTransfer.value) {
            return ArrowLeftRight;
        }

        return selectedTransaction.value && isIncomingTransaction(selectedTransaction.value)
            ? ArrowDownLeft
            : ArrowUpRight;
    });

    function startEdit(): void {
        const transaction = selectedTransaction.value;

        if (!transaction || isTransfer.value) {
            return;
        }

        editForm.amount = transaction.amount;
        editForm.categoryId = transaction.categoryId ?? "";
        editForm.date = transaction.date;
        editForm.description = transaction.description ?? "";
        mutationError.value = "";
        isEditing.value = true;
    }

    function cancelEdit(): void {
        if (!isMutating.value) {
            isEditing.value = false;
            mutationError.value = "";
        }
    }

    function validateEdit(): Record<string, string> {
        return {
            amount: isPositiveTransactionAmount(editForm.amount) ? "" : "Enter an amount greater than zero, like 24.50.",
            categoryId: editableCategories.value.some((category) => category.id === editForm.categoryId)
                ? ""
                : "Choose a category.",
            date: editForm.date ? "" : "Choose a date.",
        };
    }

    async function saveEdit(): Promise<void> {
        const transaction = selectedTransaction.value;

        if (!transaction || isMutating.value) {
            return;
        }

        const payload: UpdateTransactionRequest = {};
        const amount = editForm.amount.trim();
        const description = editForm.description.trim();

        if (amount !== transaction.amount) {
            payload.amount = amount;
        }

        if (editForm.categoryId !== transaction.categoryId) {
            payload.categoryId = editForm.categoryId;
        }

        if (editForm.date !== transaction.date) {
            payload.date = editForm.date;
        }

        if (description !== (transaction.description ?? "")) {
            payload.description = description;
        }

        if (Object.keys(payload).length === 0) {
            isEditing.value = false;
            activityStatus.value = "No changes to save.";
            return;
        }

        isMutating.value = true;
        mutationError.value = "";
        mutationController = new AbortController();

        try {
            const updated = await transactionsApi.update(transaction.id, payload, mutationController.signal);
            transactions.value = mergeTransactions(transactions.value, [updated]);
            isEditing.value = false;
            activityStatus.value = "Transaction changes saved.";
        }
        catch (error) {
            if (!mutationController.signal.aborted) {
                mutationError.value = describeActivityError(error, "We couldn't save these changes. Please try again.");
            }
        }
        finally {
            isMutating.value = false;
        }
    }

    function openDeleteConfirmation(): void {
        mutationError.value = "";
        isDeleteSheetOpen.value = true;
    }

    async function deleteTransaction(): Promise<void> {
        const transaction = selectedTransaction.value;

        if (!transaction || isMutating.value) {
            return;
        }

        isMutating.value = true;
        mutationError.value = "";
        mutationController = new AbortController();

        try {
            await transactionsApi.delete(transaction.id, mutationController.signal);
            const deletedTransfer = isTransfer.value;
            transactions.value = removeTransactionOperation(transactions.value, transaction);
            isDeleteSheetOpen.value = false;
            await router.replace({ name: "transactions", query: returnQuery.value });
            activityStatus.value = deletedTransfer ? "Transfer deleted." : "Transaction deleted.";
        }
        catch (error) {
            if (!mutationController.signal.aborted) {
                mutationError.value = describeActivityError(error, "We couldn't delete this transaction. Please try again.");
            }
        }
        finally {
            isMutating.value = false;
        }
    }

    watch(transactionId, () => {
        isEditing.value = false;
        isDeleteSheetOpen.value = false;
        mutationError.value = "";
    });

    onMounted(() => {
        void load();
    });

    onScopeDispose(() => {
        mutationController?.abort();
    });
</script>

<style scoped lang="scss">
    @use "../theme/layout" as *;

    .detail-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
        margin-bottom: 24px;
    }

    .detail-header h1 {
        margin: 4px 0 0;
        color: var(--app-text);
        font-size: var(--app-text-3xl);
        font-weight: 650;
        font-variant-numeric: tabular-nums;
        letter-spacing: var(--app-tracking-tight);
        overflow-wrap: anywhere;
    }

    .detail-header p {
        margin: 0;
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
    }

    .detail-icon {
        display: grid;
        flex: 0 0 auto;
        width: 48px;
        height: 48px;
        place-items: center;
        border-radius: var(--app-radius-xl);
        background: var(--color-primary);
        color: var(--color-on-primary);
        box-shadow: var(--app-shadow-float);
    }

    .detail-notice {
        display: grid;
        justify-items: start;
        gap: 10px;
        padding: 22px;
        border-radius: var(--app-radius-xl);
        background: var(--app-card);
        box-shadow: var(--app-shadow-float);
        color: var(--app-text-muted);
        line-height: 1.5;
    }

    .detail-notice h1,
    .detail-notice p {
        margin: 0;
    }

    .detail-notice h1 {
        color: var(--app-text);
        font-size: var(--app-text-lg);
    }

    .text-action {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        min-height: 44px;
        color: var(--color-primary);
        font-weight: 650;
        text-underline-offset: 4px;
    }

    .detail-card,
    .edit-card {
        margin: 0;
        padding: 6px 18px;
        border-radius: var(--app-radius-xl);
        background: var(--app-card);
        box-shadow: var(--app-shadow-float);
    }

    .edit-card {
        padding: 20px;
    }

    .detail-card div {
        display: grid;
        grid-template-columns: minmax(90px, 0.7fr) minmax(0, 1.3fr);
        gap: 18px;
        padding: 15px 0;
    }

    .detail-card div + div {
        border-top: 1px solid var(--app-sunken);
    }

    .detail-card dt,
    .detail-card dd {
        margin: 0;
        overflow-wrap: anywhere;
    }

    .detail-card dt {
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
    }

    .detail-card dd {
        color: var(--app-text);
        font-size: var(--app-text-sm);
        font-weight: 650;
        text-align: right;
    }

    .transfer-guidance {
        margin: 20px 0 22px;
        padding: 14px 16px;
        border-radius: var(--app-radius-lg);
        background: var(--app-sunken);
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
        line-height: 1.5;
    }

    .detail-actions,
    .form-actions {
        display: grid;
        gap: 10px;
        margin-top: 24px;
    }

    .currency-suffix {
        position: absolute;
        top: 50%;
        right: 18px;
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
        font-weight: 650;
        transform: translateY(-50%);
    }

    .date-control,
    .note-control {
        width: 100%;
        min-height: 54px;
        padding: 0 18px;
        border: 1px solid transparent;
        border-radius: var(--app-radius-lg);
        background: var(--app-sunken);
        color: var(--app-text);
        font: inherit;
    }

    .date-control {
        font-variant-numeric: tabular-nums;
    }

    .note-control {
        min-height: 112px;
        padding-block: 14px;
        resize: vertical;
        line-height: 1.5;
    }

    .date-control:focus-visible,
    .note-control:focus-visible {
        outline: 2px solid var(--color-primary);
        outline-offset: 2px;
    }

    .date-control[aria-invalid="true"] {
        outline-color: var(--color-danger-foreground);
    }

    @include compact {
        .detail-card div {
            grid-template-columns: minmax(78px, 0.65fr) minmax(0, 1.35fr);
            gap: 12px;
        }
    }
</style>
