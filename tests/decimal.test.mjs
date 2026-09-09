import assert from "node:assert/strict";
import { test } from "node:test";
import { addDecimal, isDecimalInput, sumDecimals } from "../src/utils/decimal.ts";

test("adding aligns operands that carry different fraction lengths", () => {
    assert.equal(addDecimal("1250", "0.55"), "1250.55");
    assert.equal(addDecimal("0.1", "0.2"), "0.3");
    assert.equal(addDecimal("10.005", "0.99"), "10.995");
});

test("adding stays exact where floating point would drift", () => {
    assert.notEqual(0.1 + 0.2, 0.3);
    assert.equal(addDecimal("0.1", "0.2"), "0.3");
    assert.equal(sumDecimals(["0.1", "0.1", "0.1", "0.1", "0.1", "0.1", "0.1"]), "0.7");
});

test("adding carries across the decimal separator", () => {
    assert.equal(addDecimal("0.99", "0.01"), "1.00");
    assert.equal(addDecimal("9.9", "0.1"), "10.0");
});

test("negative amounts subtract and can cross zero", () => {
    assert.equal(addDecimal("100.00", "-40.50"), "59.50");
    assert.equal(addDecimal("40.50", "-100.00"), "-59.50");
    assert.equal(addDecimal("-0.50", "0.50"), "0.00");
});

test("a currency with no minor unit adds without inventing decimals", () => {
    assert.equal(addDecimal("1200", "340"), "1540");
});

test("a currency with three minor digits keeps all of them", () => {
    assert.equal(addDecimal("1.234", "2.001"), "3.235");
});

test("summing an empty list is zero rather than an empty string", () => {
    assert.equal(sumDecimals([]), "0");
});

test("summing keeps precision across many amounts", () => {
    assert.equal(sumDecimals(["257.84", "0", "1026.66"]), "1284.50");
});

test("adding refuses values it cannot represent truthfully", () => {
    assert.throws(() => addDecimal("", "1"), TypeError);
    assert.throws(() => addDecimal("1,5", "1"), TypeError);
    assert.throws(() => addDecimal("NaN", "1"), TypeError);
    assert.throws(() => addDecimal("1e3", "1"), TypeError);
});

test("decimal input accepts the shapes the API round-trips and rejects the rest", () => {
    assert.equal(isDecimalInput("0"), true);
    assert.equal(isDecimalInput("1250"), true);
    assert.equal(isDecimalInput("-40.50"), true);
    assert.equal(isDecimalInput("  12.5  "), true);
    assert.equal(isDecimalInput(""), false);
    assert.equal(isDecimalInput("."), false);
    assert.equal(isDecimalInput("12."), false);
    assert.equal(isDecimalInput("1,5"), false);
});
