<template>
    <section
        v-if="!hideEmpty || connections.length || loadFailed"
        class="banking"
        aria-labelledby="banking-title"
    >
        <h2 id="banking-title">
            Bank connections
        </h2>

        <p
            v-if="error"
            class="banking-error"
            role="alert"
        >
            {{ error }}
        </p>
        <p
            v-if="notice"
            class="banking-notice"
            role="status"
        >
            {{ notice }}
        </p>

        <div
            v-if="loading && !connections.length"
            class="banking-loading"
            aria-busy="true"
        >
            <span
                class="sr-only"
                role="status"
            >Loading bank connections.</span>
            <span
                class="skeleton skeleton-tile"
                aria-hidden="true"
            />
            <span
                class="skeleton-lines"
                aria-hidden="true"
            >
                <span class="skeleton skeleton-name" />
                <span class="skeleton skeleton-meta" />
            </span>
        </div>
        <BaseButton
            v-else-if="loadFailed"
            type="button"
            variant="secondary"
            @click="load"
        >
            Try again
        </BaseButton>
        <template v-else>
            <div
                v-if="!current.length && !hideEmpty"
                class="banking-empty"
            >
                <span
                    class="empty-tile"
                    aria-hidden="true"
                >
                    <Landmark
                        :size="22"
                        :stroke-width="1.9"
                    />
                </span>
                <p class="empty-title">
                    Keep balances up to date automatically
                </p>
                <p class="empty-text">
                    Connect a bank to import its accounts and completed transactions. They update on their own every few hours.
                </p>
                <BaseButton
                    type="button"
                    :disabled="busy"
                    @click="startConnect()"
                >
                    Connect a bank
                </BaseButton>
            </div>

            <template v-else-if="current.length">
                <div class="connection-list">
                    <BankConnectionCard
                        v-for="connection in current"
                        :key="connection.id"
                        :connection="connection"
                        :accounts="accounts"
                        :busy="busy"
                        :syncing="syncingId === connection.id"
                        @reconnect="startConnect(connection)"
                        @sync="sync(connection)"
                        @disconnect="disconnect(connection)"
                    />
                </div>
                <BaseButton
                    class="connect-another"
                    type="button"
                    variant="outline"
                    :disabled="busy"
                    @click="startConnect()"
                >
                    <Plus
                        :size="18"
                        :stroke-width="2.4"
                        aria-hidden="true"
                    />
                    Connect another bank
                </BaseButton>
            </template>

            <details
                v-if="past.length"
                class="past-connections"
            >
                <summary>
                    <ChevronRight
                        class="summary-icon"
                        :size="16"
                        :stroke-width="2.4"
                        aria-hidden="true"
                    />
                    Past connections ({{ past.length }})
                </summary>
                <BankConnectionCard
                    v-for="connection in past"
                    :key="connection.id"
                    :connection="connection"
                    :accounts="accounts"
                    :busy="busy"
                    past
                />
            </details>
        </template>
    </section>

    <ConnectBankSheet
        :open="isSheetOpen"
        :reconnect-bank="reconnectTarget?.bankName"
        :reconnect-country="reconnectTarget?.country"
        @close="isSheetOpen = false"
    />
</template>

<script setup lang="ts">
    import { computed, onMounted, ref } from "vue";
    import { ChevronRight, Landmark, Plus } from "@lucide/vue";
    import { bankingApi, type BankConnection } from "../../api/banking";
    import type { Account } from "../../api/accounts";
    import { describeBankingError, isPastConnection } from "../../utils/banking";
    import BaseButton from "../base/BaseButton.vue";
    import BankConnectionCard from "./BankConnectionCard.vue";
    import ConnectBankSheet from "./ConnectBankSheet.vue";

    defineProps<{
        accounts: Account[];
        hideEmpty?: boolean;
    }>();

    const emit = defineEmits<{
        changed: [];
        synced: [accountIds: string[]];
    }>();

    const connections = ref<BankConnection[]>([]);
    const loading = ref(false);
    const loadFailed = ref(false);
    const working = ref(false);
    const syncingId = ref("");
    const error = ref("");
    const notice = ref("");
    const isSheetOpen = ref(false);
    const reconnectTarget = ref<BankConnection | null>(null);

    const busy = computed(() => loading.value || working.value);
    const current = computed(() => connections.value.filter((item) => !isPastConnection(item, connections.value)));
    const past = computed(() => connections.value.filter((item) => isPastConnection(item, connections.value)));

    function startConnect(connection: BankConnection | null = null): void {
        reconnectTarget.value = connection;
        isSheetOpen.value = true;
    }

    async function load(): Promise<void> {
        loading.value = true;
        loadFailed.value = false;
        error.value = "";

        try {
            connections.value = await bankingApi.list();
        }
        catch (cause) {
            error.value = describeBankingError(
                cause,
                "We couldn’t load your bank connections. Try again in a moment.",
            );
            loadFailed.value = true;
        }
        finally {
            loading.value = false;
        }
    }

    async function sync(connection: BankConnection): Promise<void> {
        working.value = true;
        syncingId.value = connection.id;
        error.value = "";
        notice.value = `Syncing ${connection.bankName}. This can take a few minutes…`;
        let failure = "";

        try {
            const result = await bankingApi.sync(connection.id);

            if (result.lastError || result.status !== "ACTIVE") {
                notice.value = `${connection.bankName} needs attention. See its connection below.`;
            }
            else {
                notice.value = `${connection.bankName} synced.`;
            }
        }
        catch (cause) {
            failure = describeBankingError(cause);
            notice.value = "";
        }
        finally {
            await load();
            error.value = failure || error.value;
            emit("synced", syncedAccountIds(connection));
            syncingId.value = "";
            working.value = false;
        }
    }

    function syncedAccountIds(connection: BankConnection): string[] {
        const refreshed = connections.value.find((item) => item.id === connection.id) ?? connection;
        const accountIds = [...connection.accounts, ...refreshed.accounts].map((account) => account.accountId);

        return [...new Set(accountIds)];
    }

    async function disconnect(connection: BankConnection): Promise<void> {
        if (!window.confirm(`Disconnect ${connection.bankName}? Imported accounts and transactions stay, but they’ll stop updating.`)) {
            return;
        }

        working.value = true;
        error.value = "";
        notice.value = "";

        try {
            await bankingApi.disconnect(connection.id);
            await load();
            notice.value = `${connection.bankName} disconnected. Imported accounts and transactions were kept.`;
            emit("changed");
        }
        catch (cause) {
            error.value = describeBankingError(cause);
        }
        finally {
            working.value = false;
        }
    }

    defineExpose({ startConnect });

    onMounted(load);
</script>

<style scoped>
    .banking {
        margin-top: 48px;
    }

    h2 {
        margin: 0 0 16px;
        color: var(--app-text);
        font-size: var(--app-text-lg);
        font-weight: 650;
        letter-spacing: var(--app-tracking-snug);
    }

    .banking-error,
    .banking-notice {
        margin: 0 0 16px;
        font-size: var(--app-text-base);
        line-height: 1.5;
        overflow-wrap: anywhere;
    }

    .banking-error {
        padding: 14px 16px;
        border-radius: var(--app-radius-lg);
        background: var(--color-danger-background);
        color: var(--color-danger-foreground);
    }

    .banking-notice {
        color: var(--app-text-muted);
    }

    .banking-loading {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 16px;
        border-radius: var(--app-radius-xl);
        background: var(--app-card);
        box-shadow: var(--app-shadow-float);
    }

    .skeleton {
        display: block;
        border-radius: 999px;
        background: var(--app-skeleton);
    }

    .skeleton-tile {
        flex: 0 0 auto;
        width: 40px;
        height: 40px;
        border-radius: 13px;
    }

    .skeleton-lines {
        display: grid;
        flex: 1;
        gap: 8px;
    }

    .skeleton-name {
        width: min(55%, 160px);
        height: 14px;
    }

    .skeleton-meta {
        width: min(35%, 100px);
        height: 10px;
    }

    .banking-empty {
        padding: 24px 20px 20px;
        border-radius: var(--app-radius-xl);
        background: var(--app-card);
        box-shadow: var(--app-shadow-float);
        text-align: center;
    }

    .empty-tile {
        display: inline-grid;
        place-items: center;
        width: 48px;
        height: 48px;
        border-radius: 15px;
        background: var(--app-sunken);
        color: var(--color-primary);
    }

    .empty-title {
        margin: 14px 0 0;
        color: var(--app-text);
        font-size: var(--app-text-md);
        font-weight: 650;
        letter-spacing: var(--app-tracking-snug);
    }

    .empty-text {
        max-width: 34ch;
        margin: 6px auto 20px;
        color: var(--app-text-muted);
        font-size: var(--app-text-base);
        line-height: 1.5;
    }

    .connection-list {
        display: grid;
        gap: 14px;
    }

    .connect-another {
        margin-top: 16px;
    }

    .past-connections {
        margin-top: 24px;
    }

    .past-connections summary {
        display: flex;
        align-items: center;
        gap: 6px;
        width: fit-content;
        min-height: 44px;
        padding: 0 8px 0 4px;
        border-radius: var(--app-radius-md);
        color: var(--app-text-muted);
        cursor: pointer;
        font-size: var(--app-text-sm);
        font-weight: 600;
        list-style: none;
    }

    .past-connections summary::-webkit-details-marker {
        display: none;
    }

    .past-connections summary:hover {
        color: var(--app-text);
    }

    .summary-icon {
        transition: transform 160ms var(--app-ease);
    }

    .past-connections[open] .summary-icon {
        transform: rotate(90deg);
    }

    @media (prefers-reduced-motion: reduce) {
        .summary-icon {
            transition: none;
        }
    }

    .past-connections .connection + .connection {
        border-top: 1px solid var(--color-border-subtle);
    }
</style>
