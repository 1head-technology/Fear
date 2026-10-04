import { onScopeDispose, ref } from "vue";
import { accountsApi } from "../api/accounts";
import type { Account, CreateAccountRequest } from "../api/accounts";
import { ApiError } from "../api/error";
import type { AccountBalanceState } from "../utils/accounts";

export function describeAccountError(error: unknown, fallback: string): string {
    if (error instanceof ApiError && error.status === 0) {
        return "We couldn't connect. Check your connection and try again.";
    }

    return fallback;
}

export function useAccounts() {
    const accounts = ref<Account[]>([]);
    const balances = ref(new Map<string, AccountBalanceState>());
    const isLoading = ref(false);
    const isSubmitting = ref(false);
    const loadError = ref("");

    const controller = new AbortController();
    let listing: Promise<void> | null = null;
    let listVersion = 0;

    onScopeDispose(() => {
        controller.abort();
    });

    async function loadBalance(accountId: string, version: number): Promise<void> {
        try {
            const result = await accountsApi.balance(accountId, controller.signal);

            if (version === listVersion) {
                balances.value.set(accountId, { status: "ready", balance: result.balance });
            }
        }
        catch (error) {
            if (version !== listVersion || controller.signal.aborted) {
                return;
            }

            if (error instanceof ApiError && error.status === 409) {
                balances.value.set(accountId, { status: "unavailable" });
            }
            else {
                balances.value.set(accountId, { status: "error" });
            }
        }
    }

    async function loadAccounts(): Promise<void> {
        const version = listVersion + 1;
        listVersion = version;
        isLoading.value = true;
        loadError.value = "";

        let listed: Account[];

        try {
            listed = await accountsApi.list(controller.signal);
        }
        catch (error) {
            if (version === listVersion && !controller.signal.aborted) {
                loadError.value = describeAccountError(
                    error,
                    "We couldn't load your accounts. Please try again.",
                );
                isLoading.value = false;
            }

            return;
        }

        if (version !== listVersion) {
            return;
        }

        accounts.value = listed;
        balances.value = new Map(listed.map((account): [string, AccountBalanceState] => [
            account.id,
            { status: "loading" },
        ]));
        isLoading.value = false;

        // Balances settle independently so one slow request never blocks the list.
        await Promise.allSettled(listed.map((account) => loadBalance(account.id, version)));
    }

    function load(): Promise<void> {
        if (listing) {
            return listing;
        }

        listing = loadAccounts().finally(() => {
            listing = null;
        });

        return listing;
    }

    async function retryBalance(accountId: string): Promise<void> {
        balances.value.set(accountId, { status: "loading" });
        await loadBalance(accountId, listVersion);
    }

    async function refreshBalances(accountIds: readonly string[]): Promise<void> {
        const version = listVersion;
        const known = accountIds.filter((accountId) => balances.value.has(accountId));

        await Promise.allSettled(known.map((accountId) => loadBalance(accountId, version)));
    }

    async function create(payload: CreateAccountRequest): Promise<Account> {
        if (isSubmitting.value) {
            throw new Error("Account creation is already in progress.");
        }

        isSubmitting.value = true;

        try {
            const created = await accountsApi.create(payload, controller.signal);

            accounts.value = [...accounts.value, created];
            balances.value.set(created.id, { status: "loading" });
            void loadBalance(created.id, listVersion);

            return created;
        }
        finally {
            isSubmitting.value = false;
        }
    }

    return {
        accounts,
        balances,
        isLoading,
        isSubmitting,
        loadError,
        load,
        retryBalance,
        refreshBalances,
        create,
    };
}
