import assert from "node:assert/strict";
import { test } from "node:test";
import { getBrowserCurrencyOptions } from "../src/utils/currency.ts";

test("currency option names follow the application locale", () => {
    const options = getBrowserCurrencyOptions("EUR", "en");
    const euro = options.find((option) => option.code === "EUR");

    assert.equal(euro?.name, "Euro");
});
