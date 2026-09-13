<template>
    <section
        class="app-page activity-page"
        aria-labelledby="activity-title"
    >
        <template v-if="isDetailRoute">
            <RouterLink
                class="back-action"
                :to="{ name: 'transactions', query: returnQuery }"
            >
                <ArrowLeft
                    :size="18"
                    aria-hidden="true"
                />
                Back to activity
            </RouterLink>

            <div
                v-if="isLoading"
                class="activity-notice"
                role="status"
            >
                Loading transaction…
            </div>
            <div
                v-else-if="loadError"
                class="activity-notice"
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
                class="activity-notice"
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
        </template>

        <template v-else>
            <header class="activity-header">
                <div>
                    <h1 id="activity-title">
                        Activity
                    </h1>
                    <p>Every movement across your accounts.</p>
                </div>
                <button
                    class="add-activity"
                    type="button"
                    :disabled="accounts.length === 0 || Boolean(accountsError)"
                    aria-label="Add transaction"
                    @click="openTransactionSheet"
                >
                    <Plus
                        :size="22"
                        :stroke-width="2.3"
                        aria-hidden="true"
                    />
                </button>
            </header>

            <div class="activity-toolbar">
                <button
                    class="filter-trigger"
                    type="button"
                    :disabled="Boolean(accountsError)"
                    @click="isFilterSheetOpen = true"
                >
                    <SlidersHorizontal
                        :size="18"
                        aria-hidden="true"
                    />
                    Filters
                    <span v-if="activeFilterCount">{{ activeFilterCount }}</span>
                </button>
                <button
                    v-if="activeFilterCount"
                    class="clear-filter"
                    type="button"
                    @click="applyFilters({})"
                >
                    Clear
                </button>
            </div>

            <p
                v-if="filterNotice"
                class="filter-notice"
                role="status"
            >
                {{ filterNotice }}
            </p>

            <div
                v-if="isLoading"
                class="activity-list-card loading-card"
                aria-busy="true"
            >
                <span
                    class="sr-only"
                    role="status"
                >Loading activity.</span>
                <span
                    v-for="placeholder in 5"
                    :key="placeholder"
                    class="activity-skeleton"
                    aria-hidden="true"
                />
            </div>
            <div
                v-else-if="loadError"
                class="activity-notice"
            >
                <p role="alert">
                    {{ loadError }}
                </p>
                <BaseButton @click="load">
                    Try again
                </BaseButton>
            </div>
            <div
                v-else-if="accounts.length === 0 && !accountsError"
                class="activity-notice"
            >
                <h2>Add an account first</h2>
                <p>You need an account before you can record activity.</p>
                <RouterLink
                    class="text-action"
                    :to="{ name: 'accounts' }"
                >
                    Add an account
                </RouterLink>
            </div>
            <div
                v-else-if="transactions.length === 0"
                class="activity-notice"
            >
                <h2>No activity yet</h2>
                <p>Add your first expense, income, or transfer.</p>
                <BaseButton
                    :disabled="Boolean(accountsError)"
                    @click="openTransactionSheet"
                >
                    Add transaction
                </BaseButton>
            </div>
            <div
                v-else-if="filteredTransactions.length === 0"
                class="activity-notice"
            >
                <h2>No matching transactions</h2>
                <p>Try changing or clearing your filters.</p>
                <BaseButton
                    variant="secondary"
                    @click="applyFilters({})"
                >
                    Clear filters
                </BaseButton>
            </div>
            <div
                v-else
                class="activity-groups"
            >
                <section
                    v-for="group in transactionGroups"
                    :key="group.date"
                    class="activity-group"
                    :aria-labelledby="`activity-date-${group.date}`"
                >
                    <h2 :id="`activity-date-${group.date}`">
                        {{ formatGroupDate(group.date) }}
                    </h2>
                    <ul class="activity-list-card">
                        <li
                            v-for="transaction in group.transactions"
                            :key="transaction.id"
                        >
                            <TransactionRow
                                :transaction="transaction"
                                :transactions="transactions"
                                :accounts="accounts"
                                :categories="categories"
                                :return-query="returnQuery"
                            />
                        </li>
                    </ul>
                </section>
            </div>

            <p
                v-if="accountsError || categoriesError"
                class="reference-warning"
                role="alert"
            >
                {{ accountsError || categoriesError }}
                <button
                    type="button"
                    @click="load"
                >
                    Try again
                </button>
            </p>
        </template>

        <p
            class="sr-only"
            role="status"
            aria-live="polite"
        >
            {{ activityStatus }}
        </p>

        <TransactionFilterSheet
            :open="isFilterSheetOpen"
            :filters="filters"
            :accounts="accounts"
            @close="isFilterSheetOpen = false"
            @apply="applyFilters"
        />
        <NewTransactionSheet
            :open="isTransactionSheetOpen"
            :busy="isMutating"
            :submit-error="mutationError"
            :accounts="accounts"
            :default-account-id="filters.accountId ?? accounts[0]?.id ?? ''"
            :categories="categories"
            :categories-loading="categoriesLoading"
            :categories-error="categoriesError"
            @close="closeTransactionSheet"
            @retry-categories="load"
            @submit="submitTransaction"
        />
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
    import {
        ArrowDownLeft,
        ArrowLeft,
        ArrowLeftRight,
        ArrowUpRight,
        Pencil,
        Plus,
        SlidersHorizontal,
        Trash2,
    } from "@lucide/vue";
    import { accountsApi, type Account } from "../api/accounts";
    import { categoriesApi, type Category } from "../api/categories";
    import { ApiError } from "../api/error";
    import {
        transactionsApi,
        type RecordTransactionRequest,
        type RecordTransferRequest,
        type Transaction,
        type TransactionEntryRequest,
        type UpdateTransactionRequest,
    } from "../api/transactions";
    import BaseButton from "../components/base/BaseButton.vue";
    import BaseField from "../components/base/BaseField.vue";
    import BaseForm from "../components/base/BaseForm.vue";
    import BaseInput from "../components/base/BaseInput.vue";
    import BaseSelectInput from "../components/base/BaseSelectInput.vue";
    import NewTransactionSheet from "../components/transactions/NewTransactionSheet.vue";
    import TransactionDeleteSheet from "../components/transactions/TransactionDeleteSheet.vue";
    import TransactionFilterSheet from "../components/transactions/TransactionFilterSheet.vue";
    import TransactionRow from "../components/transactions/TransactionRow.vue";
    import {
        filterTransactions,
        filtersToQuery,
        groupTransactions,
        isIncomingTransaction,
        mergeTransactions,
        parseActivityFilters,
        removeTransactionOperation,
        transactionTitle,
        transactionTypeLabel,
        type ActivityFilters,
    } from "../utils/activity";
    import { formatMoney } from "../utils/money";
    import { isPositiveTransactionAmount, localDateValue } from "../utils/transactions";

    const route = useRoute();
    const router = useRouter();
    const transactions = ref<Transaction[]>([]);
    const accounts = ref<Account[]>([]);
    const categories = ref<Category[]>([]);
    const isLoading = ref(false);
    const categoriesLoading = ref(false);
    const loadError = ref("");
    const accountsError = ref("");
    const categoriesError = ref("");
    const filterNotice = ref("");
    const activityStatus = ref("");
    const isFilterSheetOpen = ref(false);
    const isTransactionSheetOpen = ref(false);
    const isDeleteSheetOpen = ref(false);
    const isEditing = ref(false);
    const isMutating = ref(false);
    const mutationError = ref("");
    const editForm = reactive({ amount: "", categoryId: "", date: "", description: "" });
    let loadController: AbortController | undefined;
    let mutationController: AbortController | undefined;

    const filters = computed(() => parseActivityFilters(route.query));
    const returnQuery = computed(() => filtersToQuery(filters.value));
    const isDetailRoute = computed(() => typeof route.params.transactionId === "string");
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
    const filteredTransactions = computed(() => filterTransactions(transactions.value, filters.value));
    const transactionGroups = computed(() => groupTransactions(filteredTransactions.value));
    const activeFilterCount = computed(() => Object.values(filters.value).filter(Boolean).length);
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
    const dateFormatter = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "long", year: "numeric" });

    function describeError(error: unknown, fallback: string): string {
        if (error instanceof ApiError && error.status === 0) {
            return "We couldn't connect. Check your connection and try again.";
        }

        return error instanceof ApiError && error.message.trim() ? error.message : fallback;
    }

    function formatLongDate(date: string): string {
        return dateFormatter.format(new Date(`${date}T12:00:00`));
    }

    function formatGroupDate(date: string): string {
        const today = localDateValue();
        const now = new Date();
        const yesterday = localDateValue(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));

        if (date === today) {
            return "Today";
        }

        return date === yesterday ? "Yesterday" : formatLongDate(date);
    }

    async function load(): Promise<void> {
        loadController?.abort();
        const controller = new AbortController();
        loadController = controller;
        isLoading.value = true;
        categoriesLoading.value = true;
        loadError.value = "";
        accountsError.value = "";
        categoriesError.value = "";
        const [transactionResult, accountResult, categoryResult] = await Promise.allSettled([
            transactionsApi.list(controller.signal),
            accountsApi.list(controller.signal),
            categoriesApi.list(controller.signal),
        ]);

        if (controller.signal.aborted) {
            return;
        }

        if (transactionResult.status === "fulfilled") {
            transactions.value = transactionResult.value;
        }
        else {
            loadError.value = describeError(transactionResult.reason, "We couldn't load your activity. Please try again.");
        }

        if (accountResult.status === "fulfilled") {
            accounts.value = accountResult.value;
        }
        else {
            accountsError.value = describeError(accountResult.reason, "Account names and filters are unavailable.");
        }

        if (categoryResult.status === "fulfilled") {
            categories.value = categoryResult.value;
        }
        else {
            categoriesError.value = describeError(categoryResult.reason, "Category names are unavailable.");
        }

        categoriesLoading.value = false;
        isLoading.value = false;
        await normalizeAccountFilter();
    }

    async function normalizeAccountFilter(): Promise<void> {
        const accountId = filters.value.accountId;

        if (!accountId || accountsError.value || accounts.value.some((account) => account.id === accountId)) {
            return;
        }

        filterNotice.value = "That account is no longer available. Showing all accounts.";
        await router.replace({
            name: isDetailRoute.value ? "transaction-detail" : "transactions",
            params: route.params,
            query: filtersToQuery({ ...filters.value, accountId: undefined }),
        });
    }

    async function applyFilters(nextFilters: ActivityFilters): Promise<void> {
        filterNotice.value = "";
        isFilterSheetOpen.value = false;
        await router.replace({ name: "transactions", query: filtersToQuery(nextFilters) });
        activityStatus.value = Object.values(nextFilters).some(Boolean)
            ? `${filteredTransactions.value.length} matching transactions.`
            : "Filters cleared.";
    }

    function openTransactionSheet(): void {
        mutationError.value = "";
        isTransactionSheetOpen.value = true;
    }

    function closeTransactionSheet(): void {
        if (!isMutating.value) {
            isTransactionSheetOpen.value = false;
        }
    }

    async function submitTransaction(payload: TransactionEntryRequest): Promise<void> {
        if (isMutating.value) {
            return;
        }

        isMutating.value = true;
        mutationError.value = "";
        mutationController = new AbortController();

        try {
            if ("sourceAccountId" in payload) {
                const created = await transactionsApi.transfer(payload as RecordTransferRequest, mutationController.signal);
                transactions.value = mergeTransactions(transactions.value, created);
                activityStatus.value = "Transfer added.";
            }
            else {
                const created = await transactionsApi.record(payload as RecordTransactionRequest, mutationController.signal);
                transactions.value = mergeTransactions(transactions.value, [created]);
                activityStatus.value = `${created.type === "EXPENSE" ? "Expense" : "Income"} added.`;
            }

            isTransactionSheetOpen.value = false;
        }
        catch (error) {
            if (!mutationController.signal.aborted) {
                mutationError.value = describeError(error, "We couldn't add this transaction. Please try again.");
            }
        }
        finally {
            isMutating.value = false;
        }
    }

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
                mutationError.value = describeError(error, "We couldn't save these changes. Please try again.");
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
                mutationError.value = describeError(error, "We couldn't delete this transaction. Please try again.");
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
        loadController?.abort();
        mutationController?.abort();
    });
</script>

<style scoped lang="scss">
    @use "../theme/layout" as *;

    .activity-page {
        padding-top: var(--app-content-top);
    }

    .activity-header,
    .detail-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
        margin-bottom: 24px;
    }

    .activity-header h1,
    .detail-header h1 {
        margin: 0;
        color: var(--app-text);
        font-size: var(--app-text-2xl);
        font-weight: 650;
        letter-spacing: var(--app-tracking-tight);
    }

    .activity-header p,
    .detail-header p {
        margin: 5px 0 0;
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
    }

    .detail-header h1 {
        margin-top: 4px;
        font-size: var(--app-text-3xl);
        font-variant-numeric: tabular-nums;
        overflow-wrap: anywhere;
    }

    .add-activity,
    .detail-icon {
        display: grid;
        flex: 0 0 auto;
        width: 48px;
        height: 48px;
        place-items: center;
        border: 0;
        border-radius: var(--app-radius-xl);
        background: var(--color-primary);
        color: var(--color-on-primary);
        box-shadow: var(--app-shadow-float);
    }

    .add-activity:disabled {
        cursor: not-allowed;
        opacity: 0.6;
    }

    .add-activity:focus-visible,
    .filter-trigger:focus-visible,
    .clear-filter:focus-visible {
        outline: 2px solid var(--color-primary);
        outline-offset: 3px;
    }

    .activity-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 24px;
    }

    .filter-trigger,
    .clear-filter {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 44px;
        padding: 0 14px;
        border: 0;
        border-radius: var(--app-radius-md);
        background: var(--app-sunken);
        color: var(--app-text);
        font-size: var(--app-text-sm);
        font-weight: 650;
    }

    .filter-trigger span {
        display: grid;
        min-width: 22px;
        height: 22px;
        place-items: center;
        border-radius: 999px;
        background: var(--color-primary);
        color: var(--color-on-primary);
        font-size: var(--app-text-xs);
    }

    .clear-filter {
        background: transparent;
        color: var(--color-primary);
    }

    .filter-notice,
    .reference-warning,
    .transfer-guidance {
        margin: -10px 0 22px;
        padding: 14px 16px;
        border-radius: var(--app-radius-lg);
        background: var(--app-sunken);
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
        line-height: 1.5;
    }

    .reference-warning {
        margin-top: 24px;
        background: var(--color-danger-background);
        color: var(--color-danger-foreground);
    }

    .reference-warning button {
        min-height: 44px;
        padding: 8px;
        border: 0;
        background: transparent;
        color: inherit;
        font-weight: 650;
    }

    .activity-groups {
        display: grid;
        gap: 28px;
    }

    .activity-group h2 {
        margin: 0 0 9px 4px;
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
        font-weight: 650;
    }

    .activity-list-card {
        margin: 0;
        padding: 5px;
        border-radius: var(--app-radius-xl);
        background: var(--app-card);
        box-shadow: var(--app-shadow-float);
        list-style: none;
    }

    .activity-list-card li + li {
        border-top: 1px solid var(--app-sunken);
    }

    .loading-card {
        display: grid;
        gap: 8px;
        padding: 10px;
    }

    .activity-skeleton {
        height: 58px;
        border-radius: var(--app-radius-lg);
        background: var(--app-skeleton);
        animation: pulse 1.4s ease-in-out infinite alternate;
    }

    .activity-notice {
        display: grid;
        justify-items: start;
        gap: 10px;
        margin-top: 38px;
        padding: 22px;
        border-radius: var(--app-radius-xl);
        background: var(--app-card);
        box-shadow: var(--app-shadow-float);
        color: var(--app-text-muted);
        line-height: 1.5;
    }

    .activity-notice h1,
    .activity-notice h2,
    .activity-notice p {
        margin: 0;
    }

    .activity-notice h1,
    .activity-notice h2 {
        color: var(--app-text);
        font-size: var(--app-text-lg);
    }

    .text-action,
    .back-action {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        min-height: 44px;
        color: var(--color-primary);
        font-weight: 650;
        text-underline-offset: 4px;
    }

    .back-action {
        width: fit-content;
        margin: -10px 0 18px -8px;
        padding: 0 8px;
        text-decoration: none;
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
        margin-top: 20px;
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

    @keyframes pulse {
        from { opacity: 0.5; }
        to { opacity: 1; }
    }

    @include compact {
        .activity-header p {
            max-width: 24ch;
        }

        .detail-card div {
            grid-template-columns: minmax(78px, 0.65fr) minmax(0, 1.35fr);
            gap: 12px;
        }
    }

    @include reduced-motion {
        .activity-skeleton {
            animation: none;
        }
    }
</style>
