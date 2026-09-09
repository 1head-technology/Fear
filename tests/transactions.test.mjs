import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { transactionsApi } from "../src/api/transactions/index.ts";
import { installHttpStub } from "./api-stub.mjs";

const transactionPayload = {
    id: "tx-1",
    userId: "user-1",
    accountId: "acc-1",
    type: "EXPENSE",
    amount: 45.55,
    currency: "EUR",
    date: "2026-04-15",
    description: "Groceries",
    categoryId: "cat-1",
    linkedTransactionId: null,
    recurring: false,
    recurrenceFrequency: null,
};

let stub;

beforeEach(() => {
    stub = installHttpStub();
});

test("listing transactions returns amounts as strings and keeps nulls intact", async () => {
    stub.reply([transactionPayload]);

    const transactions = await transactionsApi.list();

    assert.equal(stub.requests[0].url, "/transactions");
    assert.deepEqual(transactions, [{ ...transactionPayload, amount: "45.55" }]);
});

test("account activity without a range asks for the whole history", async () => {
    stub.reply([]);

    await transactionsApi.byAccount("acc-1");

    assert.equal(stub.requests[0].url, "/accounts/acc-1/transactions");
    assert.equal(stub.requests[0].params, undefined);
});

test("a date range is sent as both bounds, which is the only form the backend applies", async () => {
    stub.reply([]);

    await transactionsApi.byAccount("acc-1", { from: "2026-04-01", to: "2026-04-30" });

    assert.deepEqual(stub.requests[0].params, { from: "2026-04-01", to: "2026-04-30" });
});

test("recording a transaction posts the payload unchanged", async () => {
    stub.reply(transactionPayload, 201);
    const request = {
        accountId: "acc-1",
        type: "EXPENSE",
        amount: "45.55",
        currency: "EUR",
        date: "2026-04-15",
        description: "Groceries",
        categoryId: "cat-1",
        recurring: false,
    };

    const transaction = await transactionsApi.record(request);

    assert.equal(stub.requests[0].method, "post");
    assert.equal(stub.requests[0].url, "/transactions");
    assert.deepEqual(JSON.parse(stub.requests[0].data), request);
    assert.equal(transaction.amount, "45.55");
});

test("a transfer posts to its own endpoint and returns both linked rows", async () => {
    const out = { ...transactionPayload, id: "tx-out", type: "TRANSFER_OUT", categoryId: null, linkedTransactionId: "tx-in" };
    const income = { ...transactionPayload, id: "tx-in", type: "TRANSFER_IN", categoryId: null, linkedTransactionId: "tx-out" };
    stub.reply([out, income], 201);

    const transactions = await transactionsApi.transfer({
        sourceAccountId: "acc-1",
        destinationAccountId: "acc-2",
        amount: "200.00",
        currency: "EUR",
        date: "2026-04-15",
    });

    assert.equal(stub.requests[0].url, "/transfers");
    assert.equal(transactions.length, 2);
    assert.deepEqual(transactions.map((transaction) => transaction.linkedTransactionId), ["tx-in", "tx-out"]);
    assert.deepEqual(transactions.map((transaction) => transaction.amount), ["45.55", "45.55"]);
});

test("updating a transaction patches only the supplied fields", async () => {
    stub.reply(transactionPayload);

    await transactionsApi.update("tx-1", { description: "Weekly shop" });

    assert.equal(stub.requests[0].method, "patch");
    assert.equal(stub.requests[0].url, "/transactions/tx-1");
    assert.deepEqual(JSON.parse(stub.requests[0].data), { description: "Weekly shop" });
});

test("deleting a transaction resolves without a body and escapes the id", async () => {
    stub.reply(null, 204);

    assert.equal(await transactionsApi.delete("tx/1"), undefined);
    assert.equal(stub.requests[0].method, "delete");
    assert.equal(stub.requests[0].url, "/transactions/tx%2F1");
});
