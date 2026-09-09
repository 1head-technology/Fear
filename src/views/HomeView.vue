<template>
    <section
        class="app-page home-page"
        aria-labelledby="home-title"
    >
        <HomeAurora />
        <h1
            id="home-title"
            class="sr-only"
        >
            Home
        </h1>

        <div
            v-if="isLoading"
            class="home-notice"
            role="status"
            aria-busy="true"
        >
            <span
                class="balance-skeleton"
                aria-hidden="true"
            />
            <p>Loading your accounts…</p>
        </div>
        <div
            v-else-if="loadError"
            class="home-notice"
        >
            <p role="alert">
                {{ loadError }}
            </p>
            <BaseButton @click="load()">
                Try again
            </BaseButton>
        </div>
        <div
            v-else-if="accounts.length === 0"
            class="home-notice"
        >
            <h2>Your money, in one place</h2>
            <p>Add your first account to see its balance and recent transactions.</p>
            <RouterLink
                class="text-action"
                :to="{ name: 'accounts' }"
            >
                Add an account
            </RouterLink>
        </div>
        <template v-else>
            <section
                aria-label="Account balances"
                aria-roledescription="carousel"
            >
                <div
                    ref="carousel"
                    class="balance-carousel"
                    tabindex="0"
                    aria-label="Account balances. Use left and right arrow keys to switch accounts."
                    @scroll.passive="syncSelection"
                    @keydown.left.prevent="selectAccount(selectedIndex - 1)"
                    @keydown.right.prevent="selectAccount(selectedIndex + 1)"
                >
                    <article
                        v-for="(account, index) in accounts"
                        :key="account.id"
                        class="balance-slide"
                        aria-roledescription="slide"
                        :aria-label="`${account.name}, ${index + 1} of ${accounts.length}`"
                        :inert="index !== selectedIndex"
                    >
                        <h2 class="account-name">
                            {{ account.name }}
                        </h2>
                        <p class="account-meta">
                            {{ accountTypeLabel(account.type) }} · {{ account.currency }}
                        </p>
                        <p
                            v-if="balances.get(account.id)?.status === 'ready'"
                            class="balance-amount"
                        >
                            {{ accountBalance(account.id, account.currency) }}
                        </p>
                        <div
                            v-else-if="balances.get(account.id)?.status === 'error'"
                            class="balance-unavailable"
                        >
                            <p>Balance unavailable</p>
                            <button
                                class="text-action"
                                type="button"
                                @click="retryBalance(account.id)"
                            >
                                Try again
                            </button>
                        </div>
                        <div
                            v-else
                            class="balance-pending"
                            role="status"
                        >
                            <span
                                class="balance-skeleton"
                                aria-hidden="true"
                            />
                            <span class="sr-only">Loading balance</span>
                        </div>
                    </article>
                </div>
                <div
                    v-if="accounts.length > 1"
                    class="carousel-controls"
                >
                    <button
                        class="arrow-control"
                        type="button"
                        aria-label="Previous account"
                        :disabled="selectedIndex === 0"
                        @click="selectAccount(selectedIndex - 1)"
                    >
                        <ChevronLeft
                            :size="18"
                            aria-hidden="true"
                        />
                    </button>
                    <p
                        class="account-position"
                        aria-live="polite"
                    >
                        {{ selectedIndex + 1 }} <span>of {{ accounts.length }}</span>
                    </p>
                    <button
                        class="arrow-control"
                        type="button"
                        aria-label="Next account"
                        :disabled="selectedIndex === accounts.length - 1"
                        @click="selectAccount(selectedIndex + 1)"
                    >
                        <ChevronRight
                            :size="18"
                            aria-hidden="true"
                        />
                    </button>
                </div>
            </section>

            <section
                v-if="selectedAccount"
                class="transactions-section"
                aria-labelledby="transactions-title"
            >
                <header class="transactions-header">
                    <div>
                        <h2 id="transactions-title">
                            Transactions
                        </h2>
                        <p class="transactions-account">
                            {{ selectedAccount.name }}
                        </p>
                    </div>
                    <RouterLink
                        class="text-action"
                        :to="{ name: 'transactions', query: { accountId: selectedAccount.id } }"
                    >
                        Show all
                    </RouterLink>
                </header>
                <div
                    class="transactions-card"
                    :aria-busy="transactionsLoading"
                >
                    <div
                        v-if="transactionsLoading"
                        class="transaction-notice"
                        role="status"
                    >
                        Loading transactions…
                    </div>
                    <div
                        v-else-if="transactionsError"
                        class="transaction-notice"
                    >
                        <p role="alert">
                            {{ transactionsError }}
                        </p>
                        <button
                            class="text-action"
                            type="button"
                            @click="loadTransactions()"
                        >
                            Try again
                        </button>
                    </div>
                    <div
                        v-else-if="transactions.length === 0"
                        class="transaction-notice"
                    >
                        <h3>No transactions yet</h3>
                        <p>Transactions for this account will appear here.</p>
                    </div>
                    <ul
                        v-else
                        class="transaction-list"
                    >
                        <li
                            v-for="transaction in transactions"
                            :key="transaction.id"
                            class="transaction-row"
                        >
                            <span
                                class="transaction-icon"
                                aria-hidden="true"
                            >
                                <component
                                    :is="transaction.type.startsWith('TRANSFER') ? ArrowLeftRight : isIncoming(transaction) ? ArrowDownLeft : ArrowUpRight"
                                    :size="20"
                                    :stroke-width="1.8"
                                />
                            </span>
                            <div class="transaction-identity">
                                <p class="transaction-description">
                                    {{ transaction.description?.trim() || typeLabels[transaction.type] }}
                                </p>
                                <p class="transaction-meta">
                                    <time :datetime="transaction.date">{{ formatDate(transaction.date) }}</time> · {{ typeLabels[transaction.type] }}
                                </p>
                            </div>
                            <span
                                class="transaction-amount"
                                :class="{ 'is-incoming': isIncoming(transaction) }"
                            >{{ signedAmount(transaction) }}</span>
                        </li>
                    </ul>
                </div>
            </section>
        </template>
    </section>
</template>

<script setup lang="ts">
    import { computed, onMounted, onScopeDispose, ref, watch } from "vue";
    import { RouterLink } from "vue-router";
    import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, ChevronLeft, ChevronRight } from "@lucide/vue";
    import BaseButton from "../components/base/BaseButton.vue";
    import HomeAurora from "../components/layout/HomeAurora.vue";
    import { transactionsApi, type Transaction, type TransactionType } from "../api/transactions";
    import { useAccounts } from "../composables/useAccounts";
    import { accountTypeLabel } from "../utils/accounts";
    import { formatMoney } from "../utils/money";

    const { accounts, balances, isLoading, loadError, load, retryBalance } = useAccounts();
    const carousel = ref<HTMLDivElement | null>(null);
    const selectedIndex = ref(0);
    const selectedAccount = computed(() => accounts.value[selectedIndex.value]);
    const transactions = ref<Transaction[]>([]);
    const transactionsLoading = ref(false);
    const transactionsError = ref("");
    let transactionController: AbortController | undefined;

    const typeLabels: Record<TransactionType, string> = {
        INCOME: "Income",
        EXPENSE: "Expense",
        TRANSFER_IN: "Transfer in",
        TRANSFER_OUT: "Transfer out",
    };
    const dateFormatter = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });

    function formatDate(date: string): string {
        return dateFormatter.format(new Date(`${date}T12:00:00`));
    }

    function isIncoming(transaction: Transaction): boolean {
        return transaction.type === "INCOME" || transaction.type === "TRANSFER_IN";
    }

    function signedAmount(transaction: Transaction): string {
        const amount = isIncoming(transaction) ? transaction.amount : `-${transaction.amount}`;
        return formatMoney(amount, transaction.currency, { signDisplay: "always" });
    }

    function accountBalance(id: string, currency: string): string {
        const state = balances.value.get(id);
        return state?.status === "ready" ? formatMoney(state.balance, currency) : "";
    }

    function selectAccount(index: number): void {
        if (index < 0 || index >= accounts.value.length || !carousel.value) {
            return;
        }
        carousel.value.scrollTo({ left: index * carousel.value.clientWidth, behavior: "instant" });
        selectedIndex.value = index;
    }

    function syncSelection(): void {
        if (carousel.value && carousel.value.clientWidth > 0) {
            selectedIndex.value = Math.min(accounts.value.length - 1, Math.max(0, Math.round(carousel.value.scrollLeft / carousel.value.clientWidth)));
        }
    }

    async function loadTransactions(): Promise<void> {
        transactionController?.abort();
        const account = selectedAccount.value;
        transactions.value = [];
        transactionsError.value = "";
        if (!account) {
            transactionsLoading.value = false;
            return;
        }
        const controller = new AbortController();
        transactionController = controller;
        transactionsLoading.value = true;
        try {
            const result = await transactionsApi.byAccount(account.id, undefined, controller.signal);
            if (!controller.signal.aborted) {
                transactions.value = result.filter((transaction) => transaction.accountId === account.id)
                    .sort((first, second) => second.date.localeCompare(first.date)).slice(0, 5);
            }
        }
        catch {
            if (!controller.signal.aborted) {
                transactionsError.value = "We couldn't load these transactions. Please try again.";
            }
        }
        finally {
            if (!controller.signal.aborted) {
                transactionsLoading.value = false;
            }
        }
    }

    watch(() => selectedAccount.value?.id, () => {
        void loadTransactions();
    });
    onMounted(() => {
        void load();
    });
    onScopeDispose(() => {
        transactionController?.abort();
    });
</script>

<style scoped lang="scss">
    .transactions-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
    }

    .text-action {
        display: inline-flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        min-height: 44px;
        padding: 0 8px;
        border: 0;
        border-radius: var(--app-radius-sm);
        background: transparent;
        color: var(--color-primary);
        font-size: var(--app-text-sm);
        font-weight: 650;
        text-decoration: none;
    }

    .text-action:hover {
        background: var(--app-sunken);
    }

    .balance-carousel {
        display: flex;
        overflow-x: auto;
        overscroll-behavior-x: contain;
        scroll-snap-type: x mandatory;
        scrollbar-width: none;
        border-radius: var(--app-radius-xl);
        margin-top: 24px;
    }

    .balance-carousel::-webkit-scrollbar {
        display: none;
    }

    .balance-slide {
        flex: 0 0 100%;
        min-width: 0;
        padding: 24px 16px 20px;
        scroll-snap-align: center;
        scroll-snap-stop: always;
        text-align: center;
    }

    .account-name {
        margin: 0;
        font-size: var(--app-text-md);
        font-weight: 600;
        overflow-wrap: anywhere;
    }

    .account-meta,
    .transactions-account {
        margin: 5px 0 0;
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
        overflow-wrap: anywhere;
    }

    .balance-amount {
        margin: 18px 0 0;
        font-size: clamp(2.125rem, 9vw, 2.75rem);
        font-weight: 650;
        line-height: 1.12;
        letter-spacing: var(--app-tracking-tight);
        font-variant-numeric: tabular-nums;
        overflow-wrap: anywhere;
    }

    .balance-pending,
    .balance-unavailable {
        display: grid;
        justify-items: center;
        margin-top: 18px;
        min-height: 50px;
    }

    .balance-unavailable p {
        margin: 0;
        color: var(--app-text-muted);
    }

    .balance-skeleton {
        display: block;
        width: 180px;
        height: 42px;
        border-radius: var(--app-radius-sm);
        background: var(--app-skeleton);
    }

    .carousel-controls {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 16px;
    }

    .arrow-control {
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: var(--app-sunken);
        color: var(--app-text);
    }

    .arrow-control:hover:not(:disabled) {
        background: var(--app-nav-active);
    }

    .arrow-control:disabled {
        opacity: 0.35;
        cursor: default;
    }

    .account-position {
        margin: 0;
        font-size: var(--app-text-sm);
        font-weight: 600;
        font-variant-numeric: tabular-nums;
    }

    .account-position span {
        color: var(--app-text-muted);
    }

    .transactions-section {
        margin-top: 36px;
    }

    .transactions-header h2 {
        margin: 0;
        font-size: var(--app-text-lg);
        font-weight: 650;
        letter-spacing: var(--app-tracking-snug);
    }

    .transactions-header > div {
        min-width: 0;
    }

    .transactions-card {
        margin-top: 16px;
        padding: 6px;
        border-radius: var(--app-radius-xl);
        background: var(--app-card);
        box-shadow: var(--app-shadow-float);
    }

    .transaction-list {
        margin: 0;
        padding: 0;
        list-style: none;
    }

    .transaction-row {
        display: grid;
        grid-template-columns: 40px minmax(0, 1fr) minmax(0, auto);
        align-items: center;
        gap: 12px;
        min-height: 76px;
        padding: 12px 10px;
    }

    .transaction-icon {
        display: grid;
        place-items: center;
        width: 40px;
        height: 40px;
        border-radius: var(--app-radius-lg);
        background: var(--app-sunken);
    }

    .transaction-description {
        margin: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: var(--app-text-base);
        font-weight: 600;
    }

    .transaction-meta {
        margin: 4px 0 0;
        color: var(--app-text-muted);
        font-size: var(--app-text-xs);
        line-height: 1.5;
    }

    .transaction-amount {
        font-size: var(--app-text-base);
        font-weight: 650;
        font-variant-numeric: tabular-nums;
        text-align: right;
        overflow-wrap: anywhere;
    }

    .is-incoming {
        color: var(--color-success-foreground);
    }

    .home-notice {
        display: grid;
        justify-items: center;
        margin-top: 48px;
        text-align: center;
    }

    .home-notice h2,
    .transaction-notice h3 {
        margin: 0;
        font-size: var(--app-text-md);
        color: var(--app-text);
    }

    .home-notice p,
    .transaction-notice {
        color: var(--app-text-muted);
        font-size: var(--app-text-base);
        line-height: 1.5;
    }

    .transaction-notice {
        padding: 28px 18px;
    }

    .transaction-notice p {
        margin: 8px 0 0;
    }
</style>
