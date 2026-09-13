export type TransactionType = "INCOME" | "EXPENSE" | "TRANSFER_OUT" | "TRANSFER_IN";

export type RecurrenceFrequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";

export interface Transaction {
    id: string;
    userId: string;
    accountId: string;
    type: TransactionType;
    amount: string;
    currency: string;
    date: string;
    description: string | null;
    categoryId: string | null;
    linkedTransactionId: string | null;
    recurring: boolean;
    recurrenceFrequency: RecurrenceFrequency | null;
}

interface RecordTransactionFields {
    accountId: string;
    type: "INCOME" | "EXPENSE";
    amount: string;
    currency: string;
    date: string;
    description?: string;
    categoryId: string;
}

type RecurrenceRequest =
    | { recurring: false; recurrenceFrequency?: never }
    | { recurring: true; recurrenceFrequency: RecurrenceFrequency };

export type RecordTransactionRequest = RecordTransactionFields & RecurrenceRequest;

export interface RecordTransferRequest {
    sourceAccountId: string;
    destinationAccountId: string;
    amount: string;
    currency: string;
    date: string;
    description?: string;
}

export type TransactionEntryRequest = RecordTransactionRequest | RecordTransferRequest;

export interface UpdateTransactionRequest {
    amount?: string;
    currency?: string;
    date?: string;
    description?: string;
    categoryId?: string;
    recurring?: boolean;
    recurrenceFrequency?: RecurrenceFrequency;
}

export interface TransactionDateRange {
    from: string;
    to: string;
}
