import assert from "node:assert/strict";
import { test } from "node:test";
import { formatMoney } from "../src/utils/money.ts";

const locale = "en-US";

test("a decimal string is formatted with its currency", () => {
    assert.equal(formatMoney("1250.55", "EUR", { locale }), "€1,250.55");
    assert.equal(formatMoney("1250", "EUR", { locale }), "€1,250.00");
});

test("precision beyond a float survives, which is why amounts stay strings", () => {
    assert.equal(
        formatMoney("12345678901234567.89", "EUR", { locale }),
        "€12,345,678,901,234,567.89",
    );
    assert.notEqual(
        formatMoney("12345678901234567.89", "EUR", { locale }),
        formatMoney(Number("12345678901234567.89"), "EUR", { locale }),
    );
});

test("a zero balance formats as a real amount rather than an absent one", () => {
    assert.equal(formatMoney("0", "EUR", { locale }), "€0.00");
    assert.equal(formatMoney(0, "EUR", { locale }), "€0.00");
});

test("an empty amount is rejected instead of silently formatting as zero", () => {
    assert.throws(() => formatMoney("", "EUR", { locale }), { name: "TypeError" });
});

test("an unparseable amount is rejected instead of rendering NaN", () => {
    assert.throws(() => formatMoney("abc", "EUR", { locale }), { name: "TypeError" });
    assert.throws(() => formatMoney(" 12 ", "EUR", { locale }), { name: "TypeError" });
    assert.throws(() => formatMoney(Number.NaN, "EUR", { locale }), { name: "TypeError" });
});

test("negative zero is not shown as a negative amount", () => {
    assert.equal(formatMoney("-0", "EUR", { locale }), "€0.00");
    assert.equal(formatMoney("-0.00", "EUR", { locale }), "€0.00");
});

test("negative amounts keep their sign", () => {
    assert.equal(formatMoney("-45.50", "EUR", { locale }), "-€45.50");
});

test("an explicit sign can be requested for movements", () => {
    assert.equal(formatMoney("45.50", "EUR", { locale, signDisplay: "always" }), "+€45.50");
    assert.equal(formatMoney("0", "EUR", { locale, signDisplay: "exceptZero" }), "€0.00");
});

test("currency decides the fraction digits, not a hardcoded two", () => {
    assert.equal(formatMoney("1250", "JPY", { locale }), "¥1,250");
    assert.equal(formatMoney("1250.555", "BHD", { locale }), "BHD 1,250.555");
});

test("the same currency formats consistently across repeated calls", () => {
    const first = formatMoney("10", "USD", { locale });
    const second = formatMoney("10", "USD", { locale });

    assert.equal(first, second);
    assert.equal(first, "$10.00");
});
