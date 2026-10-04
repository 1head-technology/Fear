import assert from "node:assert/strict";
import { test } from "node:test";
import { bankingApi } from "../src/api/banking.ts";
import { bankBalanceKind, browserBankCountry, isPastConnection, parseBankCallback } from "../src/utils/banking.ts";
import { installHttpStub } from "./api-stub.mjs";

test("callback accepts exactly one code or error and rejects incomplete or oversized responses", () => {
    assert.deepEqual(parseBankCallback(new URLSearchParams("state=s&code=c")), { state: "s", code: "c" });
    assert.deepEqual(parseBankCallback(new URLSearchParams("state=s&error=access_denied")), { state: "s", error: "access_denied" });
    for (const value of ["code=c", "state=s", "state=s&code=c&error=e", `state=s&code=${"c".repeat(4097)}`]) {
        assert.equal(parseBankCallback(new URLSearchParams(value)), null);
    }
});

test("bank balances preserve null, zero and negative snapshots", async () => {
    const stub = installHttpStub();
    stub.reply([{ accounts: [
        { bookedBalance: null, availableBalance: 123.45, balance: 123.45 },
        { bookedBalance: 0, availableBalance: 5, balance: 0 },
        { bookedBalance: "-120.25", availableBalance: null, balance: "-120.25" },
        { bookedBalance: null, availableBalance: null, balance: null },
    ] }]);
    const [connection] = await bankingApi.list();
    assert.deepEqual(connection.accounts.map((account) => account.bookedBalance), [null, "0", "-120.25", null]);
    assert.deepEqual(connection.accounts.map((account) => account.availableBalance), ["123.45", "5", null, null]);
    assert.deepEqual(connection.accounts.map((account) => account.balance), ["123.45", "0", "-120.25", null]);
});

test("bank balances missing from an older response read as absent rather than zero", async () => {
    const stub = installHttpStub();
    stub.reply([{ accounts: [{ bookedBalance: null }] }]);
    const [connection] = await bankingApi.list();
    assert.equal(connection.accounts[0].availableBalance, null);
    assert.equal(connection.accounts[0].balance, null);
});

test("a sync returns the refreshed bank balance", async () => {
    const stub = installHttpStub();
    stub.reply({ accounts: [{ accountId: "a", bookedBalance: null, availableBalance: "80.10", balance: "80.10" }] });
    const connection = await bankingApi.sync("bank-1");
    assert.equal(stub.requests[0].url, "/banking/connections/bank-1/sync");
    assert.equal(connection.accounts[0].balance, "80.10");
});

test("balance labels follow which bank balance was reported", () => {
    const account = (bookedBalance, availableBalance, balance) => ({ bookedBalance, availableBalance, balance });
    assert.equal(bankBalanceKind(account(null, "123.45", "123.45")), "Available balance");
    assert.equal(bankBalanceKind(account("10", "12", "10")), "Booked balance");
    assert.equal(bankBalanceKind(account("0", null, "0")), "Booked balance");
    assert.equal(bankBalanceKind(account(null, "0", "0")), "Available balance");
    assert.equal(bankBalanceKind(account("-120.25", null, "-120.25")), "Booked balance");
    assert.equal(bankBalanceKind(account(null, null, null)), null);
});

test("authorization sends bank identity and holder type; cancellation sends no code", async () => {
    const stub = installHttpStub();
    stub.reply({ connectionId: "bank-1", url: "https://example.com/authorize" });
    await bankingApi.connect({ name: "Test bank", country: "IT", maximumConsentValidity: 86400 }, "business");
    assert.deepEqual(JSON.parse(stub.requests[0].data), { bankName: "Test bank", country: "IT", psuType: "business" });
    stub.reply({ accounts: [] });
    await bankingApi.complete({ state: "state", error: "access_denied" });
    assert.deepEqual(JSON.parse(stub.requests[1].data), { state: "state", error: "access_denied" });
    assert.ok(stub.requests[1].timeout > 15000);
});

test("bank country comes from the first supported browser region and falls back to Italy", () => {
    assert.equal(browserBankCountry(["en-US", "de-AT"]), "AT");
    assert.equal(browserBankCountry(["fr"]), "FR");
    assert.equal(browserBankCountry(["en-US", "ja-JP"]), "IT");
});

test("abandoned, cancelled, disconnected and replaced connections are grouped as past", () => {
    const connection = (id, status, accounts = []) => ({ id, status, bankName: "Bank", country: "IT", accounts });
    const replaced = connection("old", "EXPIRED");
    const linked = connection("linked", "FAILED", [{ accountId: "a" }]);
    const active = connection("new", "ACTIVE");
    const all = [replaced, linked, active, connection("p", "PENDING"), connection("c", "CANCELLED"), connection("d", "DISCONNECTED")];

    assert.deepEqual(all.filter((item) => isPastConnection(item, all)).map((item) => item.id), ["old", "p", "c", "d"]);
    assert.equal(isPastConnection(replaced, [replaced]), false);
});
