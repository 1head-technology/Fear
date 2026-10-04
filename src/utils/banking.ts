import type { BankAccountBalance, BankCallback, BankConnection } from "../api/banking";
import { ApiError } from "../api/error";

export const bankingOwnerKey = "fear.banking.owner";
export const bankingCallbackKey = "fear.banking.callback";

export const bankCountries = [
    "AT", "BE", "BG", "CY", "CZ", "DE", "DK", "EE", "ES", "FI",
    "FR", "GB", "GR", "HR", "HU", "IE", "IS", "IT", "LI", "LT",
    "LU", "LV", "MT", "NL", "NO", "PL", "PT", "RO", "SE", "SI", "SK",
];

const fallbackCountry = "IT";

export function parseBankCallback(query: URLSearchParams): BankCallback | null {
    const state = query.get("state");
    const code = query.get("code");
    const error = query.get("error");

    if (!state || state.length > 200 || Boolean(code) === Boolean(error)
        || (code && code.length > 4096) || (error && error.length > 255)) {
        return null;
    }

    return code ? { state, code } : { state, error: error! };
}

export function browserBankCountry(locales: readonly string[] = navigator.languages): string {
    for (const locale of locales) {
        const region = new Intl.Locale(locale).maximize().region;

        if (region && bankCountries.includes(region)) {
            return region;
        }
    }

    return fallbackCountry;
}

export function countryName(code: string): string {
    try {
        const names = new Intl.DisplayNames(undefined, { type: "region" });

        return names.of(code) ?? code;
    }
    catch {
        return code;
    }
}

export function isPastConnection(connection: BankConnection, all: readonly BankConnection[]): boolean {
    if (["PENDING", "CANCELLED", "DISCONNECTED"].includes(connection.status)) {
        return true;
    }

    if (connection.status !== "EXPIRED" && connection.status !== "FAILED") {
        return false;
    }

    const replaced = all.some((other) => other.id !== connection.id
        && other.status === "ACTIVE"
        && other.bankName === connection.bankName
        && other.country === connection.country);

    return replaced && connection.accounts.length === 0;
}

export function describeBankingError(cause: unknown, fallback?: string): string {
    if (cause instanceof ApiError && cause.status === 404) {
        return "Bank connections aren’t available right now. Try again later.";
    }

    if (cause instanceof ApiError && cause.status === 401) {
        return "Your sign-in expired. Sign in again to continue.";
    }

    if (cause instanceof ApiError && cause.status >= 500 && fallback) {
        return fallback;
    }

    if (cause instanceof ApiError && cause.status !== 0) {
        return cause.message;
    }

    return "Couldn’t reach the server. Check your internet connection and try again.";
}

export type BankBalanceKind = "Available balance" | "Booked balance";

export function bankBalanceKind(account: BankAccountBalance): BankBalanceKind | null {
    if (account.balance === null) {
        return null;
    }

    if (account.bookedBalance === null && account.availableBalance !== null) {
        return "Available balance";
    }

    return "Booked balance";
}
