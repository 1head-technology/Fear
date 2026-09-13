import assert from "node:assert/strict";
import test from "node:test";
import {
    filterTransactions,
    filtersToQuery,
    groupTransactions,
    mergeTransactions,
    parseActivityFilters,
    removeTransactionOperation,
    transactionKind,
    transactionTitle,
} from "../src/utils/activity.ts";

const accounts = [
    { id: "checking", userId: "user", name: "Everyday", type: "CHECKING", initialBalance: "0", currency: "EUR" },
    { id: "savings", userId: "user", name: "Rainy day", type: "SAVINGS", initialBalance: "0", currency: "EUR" },
];
const categories = [
    { id: "food", userId: null, name: "Food", type: "EXPENSE", system: true },
];
const expense = {
    id: "expense",
    userId: "user",
    accountId: "checking",
    type: "EXPENSE",
    amount: "12.50",
    currency: "EUR",
    date: "2026-09-13",
    description: null,
    categoryId: "food",
    linkedTransactionId: null,
    recurring: false,
    recurrenceFrequency: null,
};
const transferOut = {
    ...expense,
    id: "transfer-out",
    type: "TRANSFER_OUT",
    amount: "100",
    description: "",
    categoryId: null,
    linkedTransactionId: "transfer-in",
};
const transferIn = {
    ...transferOut,
    id: "transfer-in",
    accountId: "savings",
    type: "TRANSFER_IN",
    linkedTransactionId: "transfer-out",
};

test("activity queries accept only supported filters and real calendar dates", () => {
    assert.deepEqual(parseActivityFilters({
        accountId: "checking",
        kind: "expense",
        from: "2026-02-28",
        to: "2026-99-99",
        ignored: "value",
    }), {
        accountId: "checking",
        kind: "expense",
        from: "2026-02-28",
        to: undefined,
    });
    assert.deepEqual(parseActivityFilters({ kind: "refund", from: ["2026-01-01"] }), {
        accountId: undefined,
        kind: undefined,
        from: undefined,
        to: undefined,
    });
});

test("activity filters serialize without empty query values", () => {
    assert.deepEqual(filtersToQuery({ accountId: "checking", kind: "transfer" }), {
        accountId: "checking",
        kind: "transfer",
    });
});

test("activity filtering combines account, kind, and inclusive date bounds", () => {
    const olderIncome = {
        ...expense,
        id: "income",
        type: "INCOME",
        date: "2026-09-10",
    };

    assert.deepEqual(
        filterTransactions([expense, transferOut, transferIn, olderIncome], {
            accountId: "checking",
            kind: "transfer",
            from: "2026-09-13",
            to: "2026-09-13",
        }),
        [transferOut],
    );
    assert.equal(transactionKind(transferIn), "transfer");
});

test("transactions group adjacent newest-first rows by calendar date", () => {
    const previousDay = { ...expense, id: "older", date: "2026-09-12" };
    const groups = groupTransactions([expense, transferOut, previousDay]);

    assert.deepEqual(groups.map((group) => group.date), ["2026-09-13", "2026-09-12"]);
    assert.deepEqual(groups[0].transactions.map((transaction) => transaction.id), ["expense", "transfer-out"]);
});

test("merging replaces updated rows and reorders changed dates", () => {
    const older = { ...expense, id: "older", date: "2026-09-10" };
    const updated = { ...expense, date: "2026-09-09", amount: "15" };

    assert.deepEqual(
        mergeTransactions([expense, older], [updated]).map((transaction) => transaction.id),
        ["older", "expense"],
    );
});

test("deleting a transfer removes both linked rows", () => {
    assert.deepEqual(removeTransactionOperation([expense, transferOut, transferIn], transferOut), [expense]);
});

test("titles prefer notes, then categories, then linked transfer accounts", () => {
    assert.equal(transactionTitle(expense, categories, accounts), "Food");
    assert.equal(transactionTitle({ ...expense, description: "Lunch" }, categories, accounts), "Lunch");
    assert.equal(transactionTitle(transferOut, categories, accounts, transferIn), "Transfer to Rainy day");
    assert.equal(transactionTitle(transferIn, categories, accounts, transferOut), "Transfer from Everyday");
});
