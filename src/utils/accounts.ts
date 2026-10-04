import type { Account, AccountType } from "../api/accounts";
import { sumDecimals } from "./decimal";

export type AccountBalanceState =
    | { status: "loading" }
    | { status: "ready"; balance: string }
    | { status: "unavailable" }
    | { status: "error" };

/** A total is only truthful once every balance behind it has arrived. */
export type CurrencyTotal =
    | { status: "loading" }
    | { status: "partial" }
    | { status: "ready"; total: string };

export interface CurrencyGroup {
    currency: string;
    accounts: Account[];
}

const ACCOUNT_TYPE_LABELS: Readonly<Record<AccountType, string>> = {
    CHECKING: "Checking",
    SAVINGS: "Savings",
    CREDIT_CARD: "Credit card",
    CASH: "Cash",
    INVESTMENT: "Investment",
    BANK_ACCOUNT: "Bank account",
};

export const ACCOUNT_TYPES: readonly AccountType[] = [
    "CHECKING",
    "SAVINGS",
    "CREDIT_CARD",
    "CASH",
    "INVESTMENT",
    "BANK_ACCOUNT",
];

export function accountTypeLabel(type: AccountType): string {
    return ACCOUNT_TYPE_LABELS[type];
}

/** The backend defines no ordering for list endpoints, so callers sort. */
export function sortAccounts(accounts: readonly Account[], collator: Intl.Collator): Account[] {
    return [...accounts].sort((first, second) => {
        const byCurrency = collator.compare(first.currency, second.currency);

        return byCurrency === 0 ? collator.compare(first.name, second.name) : byCurrency;
    });
}

/** Amounts stay grouped by currency until a real exchange-rate contract exists. */
export function groupByCurrency(
    accounts: readonly Account[],
    collator: Intl.Collator,
    preferredCurrency?: string,
): CurrencyGroup[] {
    const groups = new Map<string, Account[]>();

    for (const account of sortAccounts(accounts, collator)) {
        const existing = groups.get(account.currency);

        if (existing) {
            existing.push(account);
        }
        else {
            groups.set(account.currency, [account]);
        }
    }

    return Array.from(groups, ([currency, grouped]) => ({ currency, accounts: grouped }))
        .sort((first, second) => {
            if (first.currency === second.currency) {
                return 0;
            }

            if (first.currency === preferredCurrency) {
                return -1;
            }

            if (second.currency === preferredCurrency) {
                return 1;
            }

            return collator.compare(first.currency, second.currency);
        });
}

export function currencyTotal(
    accounts: readonly Account[],
    balances: ReadonlyMap<string, AccountBalanceState>,
): CurrencyTotal {
    const amounts: string[] = [];
    let pending = false;
    let failed = false;

    for (const account of accounts) {
        const state = balances.get(account.id);

        if (state === undefined || state.status === "loading") {
            pending = true;
        }
        else if (state.status === "error" || state.status === "unavailable") {
            failed = true;
        }
        else {
            amounts.push(state.balance);
        }
    }

    if (pending) {
        return { status: "loading" };
    }

    if (failed) {
        return { status: "partial" };
    }

    return { status: "ready", total: sumDecimals(amounts) };
}
