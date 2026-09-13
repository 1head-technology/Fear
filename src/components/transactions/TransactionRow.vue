<template>
    <RouterLink
        class="transaction-row"
        :to="detailLocation"
        :aria-label="rowLabel"
    >
        <span
            class="transaction-icon"
            aria-hidden="true"
        >
            <component
                :is="icon"
                :size="20"
                :stroke-width="1.9"
            />
        </span>
        <span class="transaction-identity">
            <strong>{{ title }}</strong>
            <small>{{ metadata }}</small>
        </span>
        <span
            class="transaction-amount"
            :class="{ 'is-incoming': incoming }"
        >{{ amount }}</span>
        <ChevronRight
            class="transaction-chevron"
            :size="17"
            :stroke-width="2"
            aria-hidden="true"
        />
    </RouterLink>
</template>

<script setup lang="ts">
    import { computed } from "vue";
    import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, ChevronRight } from "@lucide/vue";
    import { RouterLink, type RouteLocationRaw } from "vue-router";
    import type { Account } from "../../api/accounts";
    import type { Category } from "../../api/categories";
    import type { Transaction } from "../../api/transactions";
    import {
        isIncomingTransaction,
        transactionTitle,
        transactionTypeLabel,
    } from "../../utils/activity";
    import { formatMoney } from "../../utils/money";

    const props = defineProps<{
        transaction: Transaction;
        transactions: readonly Transaction[];
        accounts: readonly Account[];
        categories: readonly Category[];
        returnQuery?: Record<string, string>;
    }>();

    const linkedTransaction = computed(() => props.transactions
        .find((transaction) => transaction.id === props.transaction.linkedTransactionId));
    const account = computed(() => props.accounts
        .find((candidate) => candidate.id === props.transaction.accountId));
    const incoming = computed(() => isIncomingTransaction(props.transaction));
    const icon = computed(() => {
        if (props.transaction.type.startsWith("TRANSFER")) {
            return ArrowLeftRight;
        }

        return incoming.value ? ArrowDownLeft : ArrowUpRight;
    });
    const title = computed(() => transactionTitle(
        props.transaction,
        props.categories,
        props.accounts,
        linkedTransaction.value,
    ));
    const metadata = computed(() => [
        account.value?.name ?? "Account unavailable",
        transactionTypeLabel(props.transaction),
    ].join(" · "));
    const amount = computed(() => {
        const signedAmount = incoming.value ? props.transaction.amount : `-${props.transaction.amount}`;
        return formatMoney(signedAmount, props.transaction.currency, { signDisplay: "always" });
    });
    const detailLocation = computed<RouteLocationRaw>(() => ({
        name: "transaction-detail",
        params: { transactionId: props.transaction.id },
        query: props.returnQuery,
    }));
    const rowLabel = computed(() => `${title.value}, ${metadata.value}, ${amount.value}`);
</script>

<style scoped>
    .transaction-row {
        display: grid;
        grid-template-columns: 42px minmax(0, 1fr) auto 18px;
        align-items: center;
        gap: 12px;
        min-height: 68px;
        padding: 10px;
        border-radius: var(--app-radius-lg);
        color: var(--app-text);
        text-decoration: none;
        transition: background 120ms var(--app-ease), transform 120ms var(--app-ease);
    }

    .transaction-row:hover {
        background: var(--app-sunken);
        text-decoration: none;
    }

    .transaction-row:focus-visible {
        outline: 2px solid var(--color-primary);
        outline-offset: 2px;
    }

    .transaction-row:active {
        transform: scale(0.99);
    }

    .transaction-icon {
        display: grid;
        width: 42px;
        height: 42px;
        place-items: center;
        border-radius: 14px;
        background: var(--app-sunken);
        color: var(--app-text-muted);
    }

    .transaction-identity {
        display: flex;
        flex-direction: column;
        min-width: 0;
        gap: 3px;
    }

    .transaction-identity strong,
    .transaction-identity small {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .transaction-identity strong {
        font-size: var(--app-text-base);
        font-weight: 650;
        letter-spacing: var(--app-tracking-snug);
    }

    .transaction-identity small {
        color: var(--app-text-muted);
        font-size: var(--app-text-xs);
        font-weight: 500;
    }

    .transaction-amount {
        color: var(--app-text);
        font-size: var(--app-text-sm);
        font-variant-numeric: tabular-nums;
        font-weight: 650;
        white-space: nowrap;
    }

    .transaction-amount.is-incoming {
        color: var(--color-primary);
    }

    .transaction-chevron {
        color: var(--app-text-muted);
    }

    @media (prefers-reduced-motion: reduce) {
        .transaction-row {
            transition: none;
        }
    }
</style>
