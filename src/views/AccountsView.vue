<template>
    <section
        class="app-page"
        aria-labelledby="accounts-title"
    >
        <h1
            id="accounts-title"
            class="sr-only"
        >
            Accounts
        </h1>

        <div
            v-if="isLoading"
            class="accounts-loading"
            aria-busy="true"
        >
            <span
                class="sr-only"
                role="status"
            >Loading your accounts.</span>
            <span
                class="skeleton skeleton-label"
                aria-hidden="true"
            />
            <span
                class="skeleton skeleton-total"
                aria-hidden="true"
            />
            <div
                class="account-card"
                aria-hidden="true"
            >
                <span
                    v-for="placeholder in 3"
                    :key="placeholder"
                    class="skeleton-row"
                >
                    <span class="skeleton skeleton-tile" />
                    <span class="skeleton skeleton-name" />
                </span>
            </div>
        </div>

        <div
            v-else-if="loadError"
            class="accounts-notice"
        >
            <p
                class="notice-text"
                role="alert"
            >
                {{ loadError }}
            </p>
            <BaseButton
                type="button"
                @click="load()"
            >
                Try again
            </BaseButton>
        </div>

        <div
            v-else-if="accounts.length === 0"
            class="accounts-empty"
        >
            <p class="empty-title">
                No accounts yet
            </p>
            <p class="empty-text">
                Connect your bank to import accounts and transactions automatically, or add an account by hand.
            </p>
            <div class="empty-actions">
                <BaseButton
                    type="button"
                    @click="bankConnections?.startConnect()"
                >
                    <Landmark
                        :size="18"
                        :stroke-width="2.2"
                        aria-hidden="true"
                    />
                    Connect a bank
                </BaseButton>
                <BaseButton
                    type="button"
                    variant="outline"
                    @click="openSheet"
                >
                    Add an account manually
                </BaseButton>
            </div>
        </div>

        <template v-else>
            <section
                v-for="(group, index) in summaries"
                :key="group.currency"
                class="currency-group"
                :aria-label="`Accounts in ${group.currency}`"
            >
                <p
                    class="group-label"
                    :class="{ 'is-secondary': index > 0 }"
                >
                    {{ `Total in ${group.currency}` }}
                </p>

                <p
                    v-if="group.total.status === 'ready'"
                    class="group-total"
                    :class="{ 'is-secondary': index > 0 }"
                >
                    {{ formatMoney(group.total.total, group.currency) }}
                </p>
                <span
                    v-else-if="group.total.status === 'loading'"
                    class="skeleton skeleton-total"
                    :class="{ 'is-secondary': index > 0 }"
                >
                    <span class="sr-only">Calculating the total.</span>
                </span>
                <p
                    v-else
                    class="group-total is-unavailable"
                    :class="{ 'is-secondary': index > 0 }"
                >
                    <span aria-hidden="true">&mdash;</span>
                    <span class="sr-only">Total unavailable</span>
                </p>

                <p class="group-meta">
                    <template v-if="group.total.status === 'partial'">
                        Some balances couldn't load ·
                    </template>
                    {{ group.accounts.length }} {{ group.accounts.length === 1 ? "account" : "accounts" }} · {{ group.currency }}
                </p>

                <div class="account-card">
                    <ul class="account-list">
                        <AccountRow
                            v-for="account in group.accounts"
                            :key="account.id"
                            :account="account"
                            :state="balances.get(account.id) ?? { status: 'loading' }"
                            @retry="retryBalance(account.id)"
                        />
                    </ul>
                </div>
            </section>
            <BaseButton
                class="add-account"
                type="button"
                @click="openSheet"
            >
                <Plus
                    :size="18"
                    :stroke-width="2.4"
                    aria-hidden="true"
                />
                Add account
            </BaseButton>
        </template>

        <BankConnections
            ref="bankConnections"
            :accounts="accounts"
            :hide-empty="isLoading || (!loadError && accounts.length === 0)"
            @changed="load"
            @synced="refreshBalances"
        />

        <NewAccountSheet
            :open="isSheetOpen"
            :busy="isSubmitting"
            :submit-error="submitError"
            :default-currency="defaultCurrency"
            @close="isSheetOpen = false"
            @submit="submitAccount"
        />
    </section>
</template>

<script setup lang="ts">
    import { computed, onMounted, ref, useTemplateRef } from "vue";
    import { Landmark, Plus } from "@lucide/vue";
    import AccountRow from "../components/accounts/AccountRow.vue";
    import BankConnections from "../components/accounts/BankConnections.vue";
    import NewAccountSheet from "../components/accounts/NewAccountSheet.vue";
    import BaseButton from "../components/base/BaseButton.vue";
    import type { CreateAccountRequest } from "../api/accounts";
    import { describeAccountError, useAccounts } from "../composables/useAccounts";
    import { useAuthStore } from "../stores/auth";
    import { currencyTotal, groupByCurrency } from "../utils/accounts";
    import { getBrowserCurrency } from "../utils/currency";
    import { formatMoney } from "../utils/money";

    const auth = useAuthStore();
    const {
        accounts,
        balances,
        isLoading,
        isSubmitting,
        loadError,
        load,
        retryBalance,
        refreshBalances,
        create,
    } = useAccounts();

    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
    const isSheetOpen = ref(false);
    const bankConnections = useTemplateRef("bankConnections");
    const submitError = ref("");

    const defaultCurrency = computed(() => auth.user?.defaultCurrency || getBrowserCurrency());

    const summaries = computed(() => groupByCurrency(
        accounts.value,
        collator,
        defaultCurrency.value,
    ).map((group) => ({
        ...group,
        total: currencyTotal(group.accounts, balances.value),
    })));

    function openSheet(): void {
        submitError.value = "";
        isSheetOpen.value = true;
    }

    async function submitAccount(payload: CreateAccountRequest): Promise<void> {
        submitError.value = "";

        try {
            await create(payload);
            isSheetOpen.value = false;
        }
        catch (error) {
            submitError.value = describeAccountError(
                error,
                "We couldn't add this account. Please try again.",
            );
        }
    }

    onMounted(() => {
        void load();
    });
</script>

<style scoped lang="scss">
    .add-account {
        display: flex;
        align-items: center;
        justify-content: center;
        margin-top: var(--app-space-5);
        gap: var(--app-space-2);
    }

    .currency-group + .currency-group {
        margin-top: 40px;
    }

    .group-label {
        margin: 0;
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
        font-weight: 600;
        letter-spacing: var(--app-tracking-snug);
    }

    .group-total {
        margin: 4px 0 0;
        color: var(--app-text);
        font-size: var(--app-text-3xl);
        font-weight: 650;
        font-variant-numeric: tabular-nums;
        line-height: 1.08;
        letter-spacing: var(--app-tracking-tight);
    }

    .group-total.is-secondary {
        font-size: var(--app-text-lg);
    }

    .group-total.is-unavailable {
        color: var(--app-text-muted);
        font-size: var(--app-text-lg);
    }

    .group-meta {
        margin: 6px 0 0;
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
        font-weight: 500;
    }

    .account-card {
        margin-top: 18px;
        padding: 6px;
        border-radius: var(--app-radius-xl);
        background: var(--app-card);
        box-shadow: var(--app-shadow-float);
    }

    .account-list {
        margin: 0;
        padding: 0;
        list-style: none;
    }

    .skeleton {
        display: block;
        border-radius: 999px;
        background: var(--app-skeleton);
    }

    .skeleton-label {
        width: 96px;
        height: 12px;
    }

    .skeleton-total {
        width: 172px;
        height: 34px;
        margin-top: 10px;
        border-radius: var(--app-radius-sm);
    }

    .skeleton-total.is-secondary {
        width: 116px;
        height: 22px;
    }

    .skeleton-row {
        display: flex;
        align-items: center;
        gap: 14px;
        min-height: 64px;
        padding: 12px 14px;
    }

    .skeleton-tile {
        flex: 0 0 auto;
        width: 40px;
        height: 40px;
        border-radius: 13px;
    }

    .skeleton-name {
        width: min(60%, 180px);
        height: 14px;
    }

    .notice-text {
        margin: 0 0 20px;
        padding: 16px;
        border-radius: var(--app-radius-lg);
        background: var(--color-danger-background);
        color: var(--color-danger-foreground);
        font-size: var(--app-text-base);
        line-height: 1.5;
        overflow-wrap: anywhere;
    }

    .accounts-empty {
        margin-top: 56px;
        text-align: center;
    }

    .empty-title {
        margin: 0;
        color: var(--app-text);
        font-size: var(--app-text-lg);
        font-weight: 800;
        letter-spacing: var(--app-tracking-snug);
    }

    .empty-actions {
        display: grid;
        gap: 12px;
    }

    .empty-text {
        max-width: 34ch;
        margin: 8px auto 28px;
        color: var(--app-text-muted);
        font-size: var(--app-text-base);
        line-height: 1.5;
    }

</style>
