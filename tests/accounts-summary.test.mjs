import assert from "node:assert/strict";
import { test } from "node:test";
import {
    accountTypeLabel,
    currencyTotal,
    groupByCurrency,
    sortAccounts,
} from "../src/utils/accounts.ts";

const collator = new Intl.Collator("en-US");

function account(id, name, currency, type = "CHECKING") {
    return { id, userId: "user-1", name, type, initialBalance: "1250", currency };
}

test("accounts sort by currency and then by name", () => {
    const sorted = sortAccounts([
        account("c", "Zephyr", "USD"),
        account("a", "Everyday", "EUR"),
        account("b", "Alpine", "USD"),
        account("d", "Backup", "EUR"),
    ], collator);

    assert.deepEqual(sorted.map((entry) => entry.id), ["d", "a", "b", "c"]);
});

test("grouping keeps each currency separate rather than summing across them", () => {
    const groups = groupByCurrency([
        account("a", "Everyday", "EUR"),
        account("b", "Travel", "USD"),
        account("c", "Savings", "EUR"),
    ], collator);

    assert.deepEqual(groups.map((group) => group.currency), ["EUR", "USD"]);
    assert.deepEqual(groups[0].accounts.map((entry) => entry.id), ["a", "c"]);
    assert.deepEqual(groups[1].accounts.map((entry) => entry.id), ["b"]);
});

test("the preferred currency leads regardless of alphabetical order", () => {
    const groups = groupByCurrency([
        account("a", "Everyday", "EUR"),
        account("b", "Travel", "USD"),
        account("c", "Sterling", "GBP"),
    ], collator, "USD");

    assert.deepEqual(groups.map((group) => group.currency), ["USD", "EUR", "GBP"]);
});

test("a preferred currency the user holds no account in changes nothing", () => {
    const groups = groupByCurrency([
        account("a", "Everyday", "EUR"),
        account("b", "Travel", "USD"),
    ], collator, "JPY");

    assert.deepEqual(groups.map((group) => group.currency), ["EUR", "USD"]);
});

test("a total is the exact sum once every balance has arrived", () => {
    const accounts = [account("a", "Everyday", "EUR"), account("b", "Savings", "EUR")];
    const balances = new Map([
        ["a", { status: "ready", balance: "257.84" }],
        ["b", { status: "ready", balance: "1026.66" }],
    ]);

    assert.deepEqual(currencyTotal(accounts, balances), { status: "ready", total: "1284.50" });
});

test("a balance of zero survives as a real value rather than the starting balance", () => {
    const accounts = [account("a", "Cash", "EUR")];
    const balances = new Map([["a", { status: "ready", balance: "0" }]]);

    assert.deepEqual(currencyTotal(accounts, balances), { status: "ready", total: "0" });
});

test("one balance still in flight holds the whole total back", () => {
    const accounts = [account("a", "Everyday", "EUR"), account("b", "Savings", "EUR")];
    const balances = new Map([
        ["a", { status: "ready", balance: "257.84" }],
        ["b", { status: "loading" }],
    ]);

    assert.deepEqual(currencyTotal(accounts, balances), { status: "loading" });
});

test("an account with no recorded state counts as still loading", () => {
    const accounts = [account("a", "Everyday", "EUR")];

    assert.deepEqual(currencyTotal(accounts, new Map()), { status: "loading" });
});

test("one failed balance reports a partial total instead of a wrong number", () => {
    const accounts = [account("a", "Everyday", "EUR"), account("b", "Savings", "EUR")];
    const balances = new Map([
        ["a", { status: "ready", balance: "257.84" }],
        ["b", { status: "error" }],
    ]);

    assert.deepEqual(currencyTotal(accounts, balances), { status: "partial" });
});

test("an unavailable bank balance reports a partial total instead of counting as zero", () => {
    const accounts = [account("a", "Everyday", "EUR"), account("b", "Bank", "EUR")];
    const balances = new Map([
        ["a", { status: "ready", balance: "257.84" }],
        ["b", { status: "unavailable" }],
    ]);

    assert.deepEqual(currencyTotal(accounts, balances), { status: "partial" });
});

test("loading outranks failure so the total settles before it admits a gap", () => {
    const accounts = [
        account("a", "Everyday", "EUR"),
        account("b", "Savings", "EUR"),
        account("c", "Travel", "EUR"),
    ];
    const balances = new Map([
        ["a", { status: "ready", balance: "257.84" }],
        ["b", { status: "error" }],
        ["c", { status: "loading" }],
    ]);

    assert.deepEqual(currencyTotal(accounts, balances), { status: "loading" });
});

test("account types read as sentence case labels", () => {
    assert.equal(accountTypeLabel("CHECKING"), "Checking");
    assert.equal(accountTypeLabel("CREDIT_CARD"), "Credit card");
    assert.equal(accountTypeLabel("BANK_ACCOUNT"), "Bank account");
});
