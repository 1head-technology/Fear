<template>
    <li class="account-row">
        <span
            class="account-tile"
            aria-hidden="true"
        >
            <component
                :is="icon"
                :size="20"
                :stroke-width="1.9"
            />
        </span>

        <span class="account-identity">
            <span class="account-name">{{ account.name }}</span>
            <span class="account-type">{{ typeLabel }}</span>
        </span>

        <span
            v-if="state.status === 'ready'"
            class="account-balance"
            :class="{ 'is-negative': isNegative }"
        >{{ formattedBalance }}</span>

        <span
            v-else-if="state.status === 'loading'"
            class="account-balance"
        >
            <span
                class="balance-skeleton"
                aria-hidden="true"
            />
            <span class="sr-only">Loading balance</span>
        </span>

        <span
            v-else-if="state.status === 'unavailable'"
            class="account-balance is-unavailable"
        >Balance unavailable</span>

        <button
            v-else
            type="button"
            class="balance-retry"
            :aria-label="`Retry loading the balance for ${account.name}`"
            @click="emit('retry')"
        >
            <span aria-hidden="true">&mdash;</span>
            <RefreshCw
                :size="15"
                :stroke-width="2.2"
                aria-hidden="true"
            />
        </button>
    </li>
</template>

<script setup lang="ts">
    import { computed, type Component } from "vue";
    import {
        Banknote,
        Building2,
        CreditCard,
        Landmark,
        PiggyBank,
        RefreshCw,
        TrendingUp,
    } from "@lucide/vue";
    import type { Account, AccountType } from "../../api/accounts";
    import type { AccountBalanceState } from "../../utils/accounts";
    import { accountTypeLabel } from "../../utils/accounts";
    import { formatMoney } from "../../utils/money";

    const ACCOUNT_TYPE_ICONS: Readonly<Record<AccountType, Component>> = {
        CHECKING: Landmark,
        SAVINGS: PiggyBank,
        CREDIT_CARD: CreditCard,
        CASH: Banknote,
        INVESTMENT: TrendingUp,
        BANK_ACCOUNT: Building2,
    };

    const props = defineProps<{
        account: Account;
        state: AccountBalanceState;
    }>();

    const emit = defineEmits<{
        retry: [];
    }>();

    const icon = computed(() => ACCOUNT_TYPE_ICONS[props.account.type]);
    const typeLabel = computed(() => accountTypeLabel(props.account.type));

    const formattedBalance = computed(() => props.state.status === "ready"
        ? formatMoney(props.state.balance, props.account.currency)
        : "");

    const isNegative = computed(() => props.state.status === "ready"
        && props.state.balance.trimStart().startsWith("-"));
</script>

<style scoped lang="scss">
    @use "../../theme/layout" as *;

    .account-row {
        display: grid;
        grid-template-columns: 40px minmax(0, 1fr) minmax(0, auto);
        align-items: center;
        gap: 14px;
        min-height: 64px;
        padding: 12px 14px;
    }

    .account-tile {
        display: grid;
        flex: 0 0 auto;
        place-items: center;
        width: 40px;
        height: 40px;
        border-radius: 13px;
        background: var(--app-sunken);
        color: var(--app-text);
    }

    .account-identity {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
    }

    .account-name {
        overflow: hidden;
        color: var(--app-text);
        font-size: var(--app-text-md);
        font-weight: 600;
        letter-spacing: var(--app-tracking-snug);
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .account-type {
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
        font-weight: 500;
    }

    .account-balance {
        max-width: 100%;
        color: var(--app-text);
        font-size: var(--app-text-base);
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        letter-spacing: var(--app-tracking-snug);
        overflow-wrap: anywhere;
        text-align: right;
    }

    .account-balance.is-negative {
        color: var(--color-danger-foreground);
    }

    .account-balance.is-unavailable {
        color: var(--app-text-muted);
        font-weight: 500;
    }

    .balance-skeleton {
        display: block;
        width: 68px;
        height: 14px;
        border-radius: 999px;
        background: var(--app-skeleton);
    }

    .balance-retry {
        display: flex;
        flex: 0 0 auto;
        align-items: center;
        gap: 6px;
        min-height: 36px;
        padding: 0 12px;
        border: 0;
        border-radius: 999px;
        background: var(--app-sunken);
        color: var(--app-text-muted);
        font-size: var(--app-text-base);
        font-weight: 600;
        transition: color 120ms var(--app-ease), background 120ms var(--app-ease);
    }

    .balance-retry:hover {
        background: var(--app-skeleton);
        color: var(--app-text);
    }

    @include compact {
        .account-row {
            grid-template-columns: 40px minmax(0, 1fr);
            gap: 12px;
            padding: 12px 10px;
        }

        .account-balance,
        .balance-retry {
            grid-column: 2;
            justify-self: start;
            text-align: left;
        }
    }

    @include reduced-motion {
        .balance-retry {
            transition: none;
        }
    }
</style>
