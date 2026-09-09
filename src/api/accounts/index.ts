import { http } from "../http";
import { toDecimalString } from "../money";
import type {
    Account,
    AccountBalance,
    CreateAccountRequest,
    UpdateAccountRequest,
} from "./types";

interface AccountPayload extends Omit<Account, "initialBalance"> {
    initialBalance: number | string;
}

interface AccountBalancePayload extends Omit<AccountBalance, "balance"> {
    balance: number | string;
}

function toAccount(payload: AccountPayload): Account {
    return {
        ...payload,
        initialBalance: toDecimalString(payload.initialBalance),
    };
}

function toAccountBalance(payload: AccountBalancePayload): AccountBalance {
    return {
        ...payload,
        balance: toDecimalString(payload.balance),
    };
}

export const accountsApi = {
    async list(signal?: AbortSignal): Promise<Account[]> {
        const { data } = await http.get<AccountPayload[]>("/accounts", { signal });
        return data.map(toAccount);
    },

    async create(payload: CreateAccountRequest, signal?: AbortSignal): Promise<Account> {
        const { data } = await http.post<AccountPayload>("/accounts", payload, { signal });
        return toAccount(data);
    },

    async balance(accountId: string, signal?: AbortSignal): Promise<AccountBalance> {
        const { data } = await http.get<AccountBalancePayload>(
            `/accounts/${encodeURIComponent(accountId)}/balance`, { signal },
        );
        return toAccountBalance(data);
    },

    async update(accountId: string, payload: UpdateAccountRequest, signal?: AbortSignal): Promise<Account> {
        const { data } = await http.patch<AccountPayload>(
            `/accounts/${encodeURIComponent(accountId)}`, payload, { signal },
        );
        return toAccount(data);
    },

    async delete(accountId: string, signal?: AbortSignal): Promise<void> {
        await http.delete(`/accounts/${encodeURIComponent(accountId)}`, { signal });
    },
};

export type { Account, AccountBalance, AccountType, CreateAccountRequest, UpdateAccountRequest } from "./types";
