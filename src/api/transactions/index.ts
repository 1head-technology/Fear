import { http } from "../http";
import { toDecimalString } from "../money";
import type {
    RecordTransactionRequest,
    RecordTransferRequest,
    Transaction,
    TransactionDateRange,
    UpdateTransactionRequest,
} from "./types";

interface TransactionPayload extends Omit<Transaction, "amount"> {
    amount: number | string;
}

function toTransaction(payload: TransactionPayload): Transaction {
    return {
        ...payload,
        amount: toDecimalString(payload.amount),
    };
}

export const transactionsApi = {
    async list(signal?: AbortSignal): Promise<Transaction[]> {
        const { data } = await http.get<TransactionPayload[]>("/transactions", { signal });
        return data.map(toTransaction);
    },

    async byAccount(
        accountId: string,
        range?: TransactionDateRange,
        signal?: AbortSignal,
    ): Promise<Transaction[]> {
        const { data } = await http.get<TransactionPayload[]>(
            `/accounts/${encodeURIComponent(accountId)}/transactions`, { params: range, signal },
        );
        return data.map(toTransaction);
    },

    async record(payload: RecordTransactionRequest, signal?: AbortSignal): Promise<Transaction> {
        const { data } = await http.post<TransactionPayload>("/transactions", payload, { signal });
        return toTransaction(data);
    },

    async transfer(payload: RecordTransferRequest, signal?: AbortSignal): Promise<Transaction[]> {
        const { data } = await http.post<TransactionPayload[]>("/transfers", payload, { signal });
        return data.map(toTransaction);
    },

    async update(
        transactionId: string,
        payload: UpdateTransactionRequest,
        signal?: AbortSignal,
    ): Promise<Transaction> {
        const { data } = await http.patch<TransactionPayload>(
            `/transactions/${encodeURIComponent(transactionId)}`, payload, { signal },
        );
        return toTransaction(data);
    },

    async delete(transactionId: string, signal?: AbortSignal): Promise<void> {
        await http.delete(`/transactions/${encodeURIComponent(transactionId)}`, { signal });
    },
};

export type {
    RecordTransactionRequest,
    RecordTransferRequest,
    RecurrenceFrequency,
    Transaction,
    TransactionDateRange,
    TransactionEntryRequest,
    TransactionType,
    UpdateTransactionRequest,
} from "./types";
