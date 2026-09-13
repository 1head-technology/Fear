import { onScopeDispose, ref } from "vue";
import { accountsApi, type Account } from "../api/accounts";
import { categoriesApi, type Category } from "../api/categories";
import { ApiError } from "../api/error";
import { transactionsApi, type Transaction } from "../api/transactions";

export function describeActivityError(error: unknown, fallback: string): string {
    if (error instanceof ApiError && error.status === 0) {
        return "We couldn't connect. Check your connection and try again.";
    }

    return error instanceof ApiError && error.message.trim() ? error.message : fallback;
}

export function useActivityData() {
    const transactions = ref<Transaction[]>([]);
    const accounts = ref<Account[]>([]);
    const categories = ref<Category[]>([]);
    const isLoading = ref(false);
    const categoriesLoading = ref(false);
    const loadError = ref("");
    const accountsError = ref("");
    const categoriesError = ref("");
    let loadController: AbortController | undefined;

    onScopeDispose(() => {
        loadController?.abort();
    });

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
            loadError.value = describeActivityError(transactionResult.reason, "We couldn't load your activity. Please try again.");
        }

        if (accountResult.status === "fulfilled") {
            accounts.value = accountResult.value;
        }
        else {
            accountsError.value = describeActivityError(accountResult.reason, "Account names and filters are unavailable.");
        }

        if (categoryResult.status === "fulfilled") {
            categories.value = categoryResult.value;
        }
        else {
            categoriesError.value = describeActivityError(categoryResult.reason, "Category names are unavailable.");
        }

        categoriesLoading.value = false;
        isLoading.value = false;
    }

    return {
        transactions,
        accounts,
        categories,
        isLoading,
        categoriesLoading,
        loadError,
        accountsError,
        categoriesError,
        load,
    };
}
