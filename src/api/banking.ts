import { http } from "./http";
import { toDecimalString } from "./money";

export interface Bank {
    name: string;
    country: string;
    maximumConsentValidity: number;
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
    accounts: {
        accountId: string;
        currency: string;
        bookedBalance: string | number | null;
        balanceUpdatedAt: string | null;
    }[];
}

export interface BankCallback {
    state: string;
    code?: string;
    error?: string;
}

function normalize(connection: BankConnection): BankConnection {
    return {
        ...connection,
        accounts: connection.accounts.map((account) => ({
            ...account,
            bookedBalance: account.bookedBalance === null ? null : toDecimalString(account.bookedBalance),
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
        const { data } = await http.get<BankConnection[]>("/banking/connections");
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
        const { data } = await http.post<BankConnection>("/banking/connections/complete", payload, syncOptions);
        return normalize(data);
    },
    async sync(id: string): Promise<BankConnection> {
        const { data } = await http.post<BankConnection>(`/banking/connections/${encodeURIComponent(id)}/sync`, undefined, syncOptions);
        return normalize(data);
    },
    async disconnect(id: string): Promise<void> {
        await http.delete(`/banking/connections/${encodeURIComponent(id)}`);
    },
};
