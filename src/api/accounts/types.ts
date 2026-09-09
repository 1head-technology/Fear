export type AccountType = "CHECKING" | "SAVINGS" | "CREDIT_CARD" | "CASH" | "INVESTMENT" | "BANK_ACCOUNT";

export interface Account {
    id: string;
    userId: string;
    name: string;
    type: AccountType;
    initialBalance: string;
    currency: string;
}

export interface AccountBalance {
    accountId: string;
    balance: string;
    currency: string;
}

export interface CreateAccountRequest {
    name: string;
    type: AccountType;
    initialBalance: string;
    currency: string;
}

export interface UpdateAccountRequest {
    name?: string;
    type?: AccountType;
    initialBalance?: string;
    currency?: string;
}
