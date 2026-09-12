import assert from "node:assert/strict";
import test from "node:test";
import {
    categoriesForType,
    isPositiveTransactionAmount,
    localDateValue,
    searchTransactionCategories,
} from "../src/utils/transactions.ts";

test("transaction amounts must be positive decimal strings", () => {
    assert.equal(isPositiveTransactionAmount("24.50"), true);
    assert.equal(isPositiveTransactionAmount(" 0.01 "), true);
    assert.equal(isPositiveTransactionAmount("0"), false);
    assert.equal(isPositiveTransactionAmount("-4"), false);
    assert.equal(isPositiveTransactionAmount("4,20"), false);
});

test("local transaction dates use calendar fields without UTC conversion", () => {
    const localDate = new Date(2026, 0, 2, 23, 30);

    assert.equal(localDateValue(localDate), "2026-01-02");
});

test("transaction categories match the selected transaction type", () => {
    const categories = [
        { id: "food", userId: null, name: "Food", type: "EXPENSE", system: true },
        { id: "salary", userId: null, name: "Salary", type: "INCOME", system: true },
    ];

    assert.deepEqual(categoriesForType(categories, "EXPENSE"), [categories[0]]);
    assert.deepEqual(categoriesForType(categories, "INCOME"), [categories[1]]);
});

test("transaction category search filters by type and name, then sorts results", () => {
    const categories = [
        { id: "travel", userId: null, name: "Travel 10", type: "EXPENSE", system: true },
        { id: "salary", userId: null, name: "Salary", type: "INCOME", system: true },
        { id: "transport", userId: null, name: "Travel 2", type: "EXPENSE", system: true },
        { id: "food", userId: null, name: "Food", type: "EXPENSE", system: true },
    ];

    assert.deepEqual(
        searchTransactionCategories(categories, "EXPENSE", " travel ").map((category) => category.id),
        ["transport", "travel"],
    );
    assert.deepEqual(searchTransactionCategories(categories, "INCOME", "travel"), []);
});
