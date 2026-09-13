import type { Account } from "../api/accounts";
import type { Category } from "../api/categories";
import type { Transaction } from "../api/transactions";

export type ActivityKind = "expense" | "income" | "transfer";

export interface ActivityFilters {
    accountId?: string;
    kind?: ActivityKind;
    from?: string;
    to?: string;
}

export interface TransactionGroup {
    date: string;
    transactions: Transaction[];
}

const activityKinds = new Set<ActivityKind>(["expense", "income", "transfer"]);
const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;

function isCalendarDate(value: string): boolean {
    const match = datePattern.exec(value);

    if (!match) {
        return false;
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day);

    return date.getFullYear() === year
        && date.getMonth() === month - 1
        && date.getDate() === day;
}

function queryValue(value: unknown): string | undefined {
    if (typeof value === "string" && value.trim()) {
        return value.trim();
    }

    return undefined;
}

export function parseActivityFilters(query: Record<string, unknown>): ActivityFilters {
    const accountId = queryValue(query.accountId);
    const kindValue = queryValue(query.kind);
    const fromValue = queryValue(query.from);
    const toValue = queryValue(query.to);

    return {
        accountId,
        kind: kindValue && activityKinds.has(kindValue as ActivityKind)
            ? kindValue as ActivityKind
            : undefined,
        from: fromValue && isCalendarDate(fromValue) ? fromValue : undefined,
        to: toValue && isCalendarDate(toValue) ? toValue : undefined,
    };
}

export function filtersToQuery(filters: ActivityFilters): Record<string, string> {
    const query: Record<string, string> = {};

    if (filters.accountId) {
        query.accountId = filters.accountId;
    }

    if (filters.kind) {
        query.kind = filters.kind;
    }

    if (filters.from) {
        query.from = filters.from;
    }

    if (filters.to) {
        query.to = filters.to;
    }

    return query;
}

export function transactionKind(transaction: Transaction): ActivityKind {
    if (transaction.type === "EXPENSE") {
        return "expense";
    }

    if (transaction.type === "INCOME") {
        return "income";
    }

    return "transfer";
}

export function filterTransactions(
    transactions: readonly Transaction[],
    filters: ActivityFilters,
): Transaction[] {
    return transactions.filter((transaction) => {
        if (filters.accountId && transaction.accountId !== filters.accountId) {
            return false;
        }

        if (filters.kind && transactionKind(transaction) !== filters.kind) {
            return false;
        }

        if (filters.from && transaction.date < filters.from) {
            return false;
        }

        if (filters.to && transaction.date > filters.to) {
            return false;
        }

        return true;
    });
}

export function groupTransactions(transactions: readonly Transaction[]): TransactionGroup[] {
    const groups: TransactionGroup[] = [];

    transactions.forEach((transaction) => {
        const lastGroup = groups[groups.length - 1];

        if (lastGroup?.date === transaction.date) {
            lastGroup.transactions.push(transaction);
            return;
        }

        groups.push({
            date: transaction.date,
            transactions: [transaction],
        });
    });

    return groups;
}

export function sortTransactions(transactions: readonly Transaction[]): Transaction[] {
    return transactions
        .map((transaction, index) => ({ transaction, index }))
        .sort((first, second) => {
            const dateOrder = second.transaction.date.localeCompare(first.transaction.date);
            return dateOrder || first.index - second.index;
        })
        .map(({ transaction }) => transaction);
}

export function mergeTransactions(
    current: readonly Transaction[],
    incoming: readonly Transaction[],
): Transaction[] {
    const incomingIds = new Set(incoming.map((transaction) => transaction.id));
    return sortTransactions([...incoming, ...current.filter((transaction) => !incomingIds.has(transaction.id))]);
}

export function removeTransactionOperation(
    transactions: readonly Transaction[],
    transaction: Transaction,
): Transaction[] {
    const removedIds = new Set([transaction.id]);

    if (transaction.linkedTransactionId) {
        removedIds.add(transaction.linkedTransactionId);
    }

    return transactions.filter((candidate) => !removedIds.has(candidate.id));
}

export function transactionTitle(
    transaction: Transaction,
    categories: readonly Category[],
    accounts: readonly Account[],
    linkedTransaction?: Transaction,
): string {
    const description = transaction.description?.trim();

    if (description) {
        return description;
    }

    if (transaction.type === "TRANSFER_OUT") {
        const destination = accounts.find((account) => account.id === linkedTransaction?.accountId);
        return destination ? `Transfer to ${destination.name}` : "Transfer out";
    }

    if (transaction.type === "TRANSFER_IN") {
        const source = accounts.find((account) => account.id === linkedTransaction?.accountId);
        return source ? `Transfer from ${source.name}` : "Transfer in";
    }

    return categories.find((category) => category.id === transaction.categoryId)?.name
        ?? (transaction.type === "INCOME" ? "Income" : "Expense");
}

export function transactionTypeLabel(transaction: Transaction): string {
    const labels = {
        EXPENSE: "Expense",
        INCOME: "Income",
        TRANSFER_IN: "Transfer in",
        TRANSFER_OUT: "Transfer out",
    } as const;

    return labels[transaction.type];
}

export function isIncomingTransaction(transaction: Transaction): boolean {
    return transaction.type === "INCOME" || transaction.type === "TRANSFER_IN";
}
