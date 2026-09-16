<template>
    <section
        class="app-page activity-page"
        aria-labelledby="activity-title"
    >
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
    </section>
</template>

<script setup lang="ts">
    import { computed, nextTick, onMounted, onScopeDispose, ref } from "vue";
    import { RouterLink, useRoute, useRouter } from "vue-router";
    import { Plus, SlidersHorizontal } from "@lucide/vue";
    import {
        transactionsApi,
        type RecordTransactionRequest,
        type RecordTransferRequest,
        type TransactionEntryRequest,
    } from "../api/transactions";
    import BaseButton from "../components/base/BaseButton.vue";
    import NewTransactionSheet from "../components/transactions/NewTransactionSheet.vue";
    import TransactionFilterSheet from "../components/transactions/TransactionFilterSheet.vue";
    import TransactionRow from "../components/transactions/TransactionRow.vue";
    import { describeActivityError, useActivityData } from "../composables/useActivityData";
    import {
        filterTransactions,
        filtersToQuery,
        groupTransactions,
        mergeTransactions,
        parseActivityFilters,
        type ActivityFilters,
    } from "../utils/activity";
    import { formatLongDate, localDateValue } from "../utils/transactions";

    const route = useRoute();
    const router = useRouter();
    const {
        transactions,
        accounts,
        categories,
        isLoading,
        categoriesLoading,
        loadError,
        accountsError,
        categoriesError,
        load: loadActivity,
    } = useActivityData();
    const filterNotice = ref("");
    const activityStatus = ref("");
    const isFilterSheetOpen = ref(false);
    const isTransactionSheetOpen = ref(false);
    const isMutating = ref(false);
    const mutationError = ref("");
    let mutationController: AbortController | undefined;

    const filters = computed(() => parseActivityFilters(route.query));
    const returnQuery = computed(() => filtersToQuery(filters.value));
    const filteredTransactions = computed(() => filterTransactions(transactions.value, filters.value));
    const transactionGroups = computed(() => groupTransactions(filteredTransactions.value));
    const activeFilterCount = computed(() => Object.values(filters.value).filter(Boolean).length);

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
        await loadActivity();
        await normalizeAccountFilter();
    }

    async function normalizeAccountFilter(): Promise<void> {
        const accountId = filters.value.accountId;

        if (!accountId || accountsError.value || accounts.value.some((account) => account.id === accountId)) {
            return;
        }

        filterNotice.value = "That account is no longer available. Showing all accounts.";
        await router.replace({
            name: "transactions",
            query: filtersToQuery({ ...filters.value, accountId: undefined }),
        });
    }

    async function closeFilterSheet(): Promise<void> {
        if (!isFilterSheetOpen.value) {
            return;
        }

        const historyRestored = new Promise<void>((resolve) => {
            window.addEventListener("popstate", () => resolve(), { once: true });
        });
        isFilterSheetOpen.value = false;
        await nextTick();
        await historyRestored;
    }

    async function applyFilters(nextFilters: ActivityFilters): Promise<void> {
        filterNotice.value = "";
        await closeFilterSheet();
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
                mutationError.value = describeActivityError(error, "We couldn't add this transaction. Please try again.");
            }
        }
        finally {
            isMutating.value = false;
        }
    }

    onMounted(() => {
        void load();
    });

    onScopeDispose(() => {
        mutationController?.abort();
    });
</script>

<style scoped lang="scss">
    @use "../theme/layout" as *;

    .activity-page {
        padding-top: var(--app-content-top);
    }

    .activity-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
        margin-bottom: 24px;
    }

    .activity-header h1 {
        margin: 0;
        color: var(--app-text);
        font-size: var(--app-text-2xl);
        font-weight: 650;
        letter-spacing: var(--app-tracking-tight);
    }

    .activity-header p {
        margin: 5px 0 0;
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
    }

    .add-activity {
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
    .reference-warning {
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

    .activity-notice h2,
    .activity-notice p {
        margin: 0;
    }

    .activity-notice h2 {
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

    @keyframes pulse {
        from { opacity: 0.5; }
        to { opacity: 1; }
    }

    @include compact {
        .activity-header p {
            max-width: 24ch;
        }
    }

    @include reduced-motion {
        .activity-skeleton {
            animation: none;
        }
    }
</style>
