<template>
    <article
        class="connection"
        :class="{ 'is-past': past }"
        :aria-labelledby="titleId"
        :aria-busy="syncing"
    >
        <header class="connection-header">
            <span
                class="bank-tile"
                aria-hidden="true"
            >
                <Landmark
                    :size="20"
                    :stroke-width="1.9"
                />
            </span>
            <span class="connection-identity">
                <h3 :id="titleId">{{ connection.bankName }}</h3>
                <span
                    class="connection-status"
                    :class="{ 'needs-attention': needsAttention }"
                >{{ statusLabel }} · {{ countryName(connection.country) }}</span>
            </span>
        </header>

        <p
            v-if="problem"
            class="connection-problem"
            :class="{ 'needs-attention': needsAttention }"
        >
            {{ problem }}
        </p>

        <ul
            v-if="connection.accounts.length"
            class="bank-accounts"
        >
            <li
                v-for="account in connection.accounts"
                :key="account.accountId"
            >
                <span class="bank-account-name">{{ accountName(account.accountId, account.currency) }}</span>
                <span
                    class="bank-account-balance"
                    :class="{ 'is-unavailable': account.balance === null }"
                >{{ balanceAmount(account) }}</span>
                <span class="bank-account-note">{{ balanceNote(account) }}</span>
            </li>
        </ul>

        <dl
            v-if="showFacts"
            class="connection-facts"
        >
            <div>
                <dt>Last synced</dt>
                <dd>{{ connection.lastSyncedAt ? dateTime(connection.lastSyncedAt) : "Never" }}</dd>
            </div>
            <div>
                <dt>{{ accessExpired ? "Access expired" : "Access expires" }}</dt>
                <dd>{{ connection.validUntil ? day(connection.validUntil) : "Not set" }}</dd>
            </div>
        </dl>

        <p
            v-if="connection.skippedTransactions > 0 && !past"
            class="connection-note"
        >
            {{ skippedNote }}
        </p>

        <div
            v-if="!past && hasActions"
            class="actions"
        >
            <BaseButton
                v-if="canReconnect"
                type="button"
                size="small"
                :aria-label="`Reconnect ${connection.bankName}`"
                :disabled="busy"
                @click="emit('reconnect')"
            >
                Reconnect
            </BaseButton>
            <BaseButton
                v-if="connection.status === 'ACTIVE'"
                type="button"
                variant="secondary"
                size="small"
                :aria-label="`Sync now, ${connection.bankName}`"
                :disabled="busy"
                @click="emit('sync')"
            >
                <RefreshCw
                    :class="{ 'is-spinning': syncing }"
                    :size="16"
                    :stroke-width="2.2"
                    aria-hidden="true"
                />
                {{ syncing ? "Syncing…" : "Sync now" }}
            </BaseButton>
            <BaseButton
                v-if="canDisconnect"
                type="button"
                variant="ghost"
                size="small"
                :aria-label="`Disconnect ${connection.bankName}`"
                :disabled="busy"
                @click="emit('disconnect')"
            >
                Disconnect
            </BaseButton>
        </div>
    </article>
</template>

<script setup lang="ts">
    import { computed } from "vue";
    import { Landmark, RefreshCw } from "@lucide/vue";
    import type { Account } from "../../api/accounts";
    import type { BankAccountBalance, BankConnection } from "../../api/banking";
    import { bankBalanceKind, countryName } from "../../utils/banking";
    import { formatMoney } from "../../utils/money";
    import BaseButton from "../base/BaseButton.vue";

    const props = defineProps<{
        connection: BankConnection;
        accounts: Account[];
        busy: boolean;
        syncing?: boolean;
        past?: boolean;
    }>();

    const emit = defineEmits<{
        reconnect: [];
        sync: [];
        disconnect: [];
    }>();

    const statusLabels: Readonly<Record<string, string>> = {
        ACTIVE: "Connected",
        PENDING: "Not finished",
        CONNECTING: "Finishing connection",
        CANCELLED: "Not completed",
        FAILED: "Connection lost",
        EXPIRED: "Access expired",
        DISCONNECTED: "Disconnected",
    };

    const titleId = computed(() => `connection-${props.connection.id}`);
    const accessExpired = computed(() => {
        const validUntil = props.connection.validUntil;

        return Boolean(validUntil && new Date(validUntil).getTime() <= Date.now());
    });
    const status = computed(() => props.connection.status);
    const statusLabel = computed(() => statusLabels[status.value] ?? status.value);
    const canReconnect = computed(() => status.value === "EXPIRED" || status.value === "FAILED");
    const canDisconnect = computed(() => ["ACTIVE", "EXPIRED", "FAILED"].includes(status.value));
    const hasActions = computed(() => canReconnect.value || canDisconnect.value);
    const showFacts = computed(() => ["ACTIVE", "EXPIRED", "FAILED"].includes(status.value) && !props.past);

    const needsAttention = computed(() => {
        if (props.past) {
            return false;
        }

        return canReconnect.value || Boolean(status.value === "ACTIVE" && props.connection.lastError);
    });

    const problem = computed(() => {
        if (status.value === "EXPIRED") {
            return "Access to this bank has expired, so balances and transactions have stopped updating.";
        }

        if (status.value === "FAILED") {
            return "Your bank ended access, or the connection couldn’t be completed.";
        }

        if (status.value === "CANCELLED") {
            return "Approval wasn’t completed at your bank, so nothing was imported.";
        }

        if (status.value === "PENDING") {
            return "Approval at your bank wasn’t finished.";
        }

        const error = props.connection.lastError;

        if (status.value !== "ACTIVE" || !error) {
            return "";
        }

        if (error.startsWith("Enable Banking request failed")) {
            return "Your bank didn’t respond during the last sync, so nothing new was imported. Try Sync now again later.";
        }

        return error;
    });

    const skippedNote = computed(() => {
        const count = props.connection.skippedTransactions;
        const entries = count === 1 ? "1 bank entry" : `${count} bank entries`;

        return `Skipped in the last sync: ${entries} without a reference or date, or with a zero amount.`;
    });

    function dateTime(value: string): string {
        return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
    }

    function day(value: string): string {
        return new Date(value).toLocaleDateString(undefined, { dateStyle: "medium" });
    }

    function accountName(accountId: string, currency: string): string {
        const account = props.accounts.find((item) => item.id === accountId);

        return account?.name ?? `${currency} account`;
    }

    function balanceAmount(account: BankAccountBalance): string {
        if (account.balance === null) {
            return "Balance unavailable";
        }

        return formatMoney(account.balance, account.currency);
    }

    function balanceNote(account: BankAccountBalance): string {
        const kind = bankBalanceKind(account);
        let note = "No bank balance received yet";

        if (kind !== null && account.balanceUpdatedAt !== null) {
            note = `${kind} as of ${dateTime(account.balanceUpdatedAt)}`;
        }
        else if (kind !== null) {
            note = kind;
        }

        if (status.value === "DISCONNECTED") {
            return `${note} · No longer updating`;
        }

        return note;
    }
</script>

<style scoped>
    .connection {
        padding: 16px;
        border-radius: var(--app-radius-xl);
        background: var(--app-card);
        box-shadow: var(--app-shadow-float);
    }

    .connection.is-past {
        background: transparent;
        box-shadow: none;
        padding-inline: 0;
    }

    .connection-header {
        display: flex;
        align-items: center;
        gap: 14px;
    }

    .bank-tile {
        display: grid;
        flex: 0 0 auto;
        place-items: center;
        width: 40px;
        height: 40px;
        border-radius: 13px;
        background: var(--app-sunken);
        color: var(--app-text);
    }

    .connection-identity {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
    }

    h3 {
        overflow: hidden;
        margin: 0;
        color: var(--app-text);
        font-size: var(--app-text-md);
        font-weight: 600;
        letter-spacing: var(--app-tracking-snug);
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .connection-status {
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
        font-weight: 500;
    }

    .connection-status.needs-attention {
        color: var(--color-danger-foreground);
        font-weight: 600;
    }

    .connection-problem,
    .connection-note {
        margin: 14px 0 0;
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
        line-height: 1.5;
        overflow-wrap: anywhere;
    }

    .connection-problem.needs-attention {
        padding: 12px 14px;
        border-radius: var(--app-radius-md);
        background: var(--color-danger-background);
        color: var(--color-danger-foreground);
    }

    .bank-accounts {
        margin: 14px 0 0;
        padding: 0;
        list-style: none;
    }

    .bank-accounts li {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 2px 12px;
        padding: 12px 0;
        border-top: 1px solid var(--color-border-subtle);
    }

    .bank-account-name {
        overflow: hidden;
        color: var(--app-text);
        font-size: var(--app-text-base);
        font-weight: 600;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .bank-account-balance {
        color: var(--app-text);
        font-size: var(--app-text-base);
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        letter-spacing: var(--app-tracking-snug);
        text-align: right;
    }

    .bank-account-balance.is-unavailable {
        color: var(--app-text-muted);
        font-weight: 500;
    }

    .bank-account-note {
        grid-column: 1 / -1;
        color: var(--app-text-muted);
        font-size: var(--app-text-xs);
        font-weight: 500;
    }

    .connection-facts {
        display: grid;
        gap: 6px;
        margin: 14px 0 0;
        padding-top: 12px;
        border-top: 1px solid var(--color-border-subtle);
        font-size: var(--app-text-sm);
    }

    .bank-accounts + .connection-facts {
        margin-top: 0;
    }

    .connection-facts div {
        display: flex;
        justify-content: space-between;
        gap: 16px;
    }

    dt {
        color: var(--app-text-muted);
    }

    dd {
        margin: 0;
        color: var(--app-text);
        font-variant-numeric: tabular-nums;
        text-align: right;
    }

    .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 16px;
    }

    .actions > * {
        flex: 1 1 120px;
    }

    .is-spinning {
        animation: spin 900ms linear infinite;
    }

    @keyframes spin {
        to {
            transform: rotate(360deg);
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .is-spinning {
            animation: none;
        }
    }
</style>
