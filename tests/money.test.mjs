import assert from "node:assert/strict";
import { test } from "node:test";
import { toDecimalString } from "../src/api/money.ts";

test("wire numbers become decimal strings without losing the written value", () => {
    assert.equal(toDecimalString(45.55), "45.55");
    assert.equal(toDecimalString(0), "0");
    assert.equal(toDecimalString(-12.5), "-12.5");
});

test("a value already sent as a string is preserved exactly", () => {
    assert.equal(toDecimalString("1250.00"), "1250.00");
});

test("a corrupt monetary value fails at the boundary instead of becoming NaN", () => {
    assert.throws(() => toDecimalString(Number.NaN), { name: "TypeError" });
    assert.throws(() => toDecimalString(Number.POSITIVE_INFINITY), { name: "TypeError" });
});
