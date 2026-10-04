import { http } from "./http";
import { toDecimalString } from "./money";

export interface Bank {
    name: string;
    country: string;
    maximumConsentValidity: number;
}

export interface BankAccountBalance {
    accountId: string;
    currency: string;
    bookedBalance: string | null;
    availableBalance: string | null;
    balance: string | null;
    balanceUpdatedAt: string | null;
}

export interface BankConnection {
    id: string;
    bankName: string;
    country: string;
    status: string;
    validUntil: string | null;
    lastSyncedAt: string | null;
    lastError: string | null;
    skippedTransactions: number;
    accounts: BankAccountBalance[];
}

type AmountPayload = string | number | null | undefined;

interface BankAccountBalancePayload extends Omit<BankAccountBalance, "bookedBalance" | "availableBalance" | "balance"> {
    bookedBalance: AmountPayload;
    availableBalance?: AmountPayload;
    balance?: AmountPayload;
}

interface BankConnectionPayload extends Omit<BankConnection, "accounts"> {
    accounts: BankAccountBalancePayload[];
}

export interface BankCallback {
    state: string;
    code?: string;
    error?: string;
}

function toNullableDecimal(value: AmountPayload): string | null {
    if (value === null || value === undefined) {
        return null;
    }

    return toDecimalString(value);
}

function normalize(connection: BankConnectionPayload): BankConnection {
    return {
        ...connection,
        accounts: connection.accounts.map((account) => ({
            ...account,
            bookedBalance: toNullableDecimal(account.bookedBalance),
            availableBalance: toNullableDecimal(account.availableBalance),
            balance: toNullableDecimal(account.balance),
        })),
    };
}

const syncOptions = { timeout: 180_000 };

export const bankingApi = {
    async banks(country: string): Promise<Bank[]> {
        const { data } = await http.get<Bank[]>("/banking/banks", { params: { country } });
        return data;
    },
    async list(): Promise<BankConnection[]> {
        const { data } = await http.get<BankConnectionPayload[]>("/banking/connections");
        return data.map(normalize);
    },
    async connect(bank: Bank, psuType: string): Promise<{ connectionId: string; url: string }> {
        const { data } = await http.post("/banking/connections", {
            bankName: bank.name,
            country: bank.country,
            psuType,
        });
        return data;
    },
    async complete(payload: BankCallback): Promise<BankConnection> {
        const { data } = await http.post<BankConnectionPayload>("/banking/connections/complete", payload, syncOptions);
        return normalize(data);
    },
    async sync(id: string): Promise<BankConnection> {
        const { data } = await http.post<BankConnectionPayload>(`/banking/connections/${encodeURIComponent(id)}/sync`, undefined, syncOptions);
        return normalize(data);
    },
    async disconnect(id: string): Promise<void> {
        await http.delete(`/banking/connections/${encodeURIComponent(id)}`);
    },
};
