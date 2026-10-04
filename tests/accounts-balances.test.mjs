import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { effectScope } from "vue";
import { useAccounts } from "../src/composables/useAccounts.ts";
import { http } from "../src/api/http.ts";
import { installHttpStub } from "./api-stub.mjs";

const accounts = [
    { id: "manual", userId: "user-1", name: "Cash", type: "CASH", initialBalance: "50", currency: "EUR" },
    { id: "bank", userId: "user-1", name: "Revolut", type: "BANK_ACCOUNT", initialBalance: "0", currency: "EUR" },
];

let stub;
let balanceReplies;

beforeEach(() => {
    stub = installHttpStub();
    balanceReplies = {};
    const adapter = http.defaults.adapter;

    http.defaults.adapter = async (config) => {
        const match = config.url.match(/^\/accounts\/([^/]+)\/balance$/);

        if (match) {
            const [data, status] = balanceReplies[match[1]];
            stub.reply(data, status);
        }
        else {
            stub.reply(accounts);
        }

        return adapter(config);
    };
});

function withAccounts() {
    const scope = effectScope();
    const state = scope.run(() => useAccounts());

    return { state, stop: () => scope.stop() };
}

test("a missing bank balance is unavailable while manual balances still load", async () => {
    balanceReplies.manual = [{ accountId: "manual", balance: "-12.50", currency: "EUR" }, 200];
    balanceReplies.bank = [{ status: 409, message: "Bank balance is unavailable; check connection sync status" }, 409];
    const { state, stop } = withAccounts();

    await state.load();

    assert.deepEqual(state.balances.value.get("manual"), { status: "ready", balance: "-12.50" });
    assert.deepEqual(state.balances.value.get("bank"), { status: "unavailable" });
    assert.equal(state.loadError.value, "");
    stop();
});

test("other balance failures stay retryable errors", async () => {
    balanceReplies.manual = [{ accountId: "manual", balance: 0, currency: "EUR" }, 200];
    balanceReplies.bank = [{ message: "Server error" }, 500];
    const { state, stop } = withAccounts();

    await state.load();

    assert.deepEqual(state.balances.value.get("manual"), { status: "ready", balance: "0" });
    assert.deepEqual(state.balances.value.get("bank"), { status: "error" });
    stop();
});

test("refreshing after a sync replaces only the affected balances", async () => {
    balanceReplies.manual = [{ accountId: "manual", balance: "50", currency: "EUR" }, 200];
    balanceReplies.bank = [{ status: 409 }, 409];
    const { state, stop } = withAccounts();

    await state.load();
    stub.requests.length = 0;
    balanceReplies.bank = [{ accountId: "bank", balance: 123.45, currency: "EUR" }, 200];

    await state.refreshBalances(["bank", "unknown"]);

    assert.deepEqual(stub.requests.map((request) => request.url), ["/accounts/bank/balance"]);
    assert.deepEqual(state.balances.value.get("bank"), { status: "ready", balance: "123.45" });
    assert.deepEqual(state.balances.value.get("manual"), { status: "ready", balance: "50" });
    stop();
});
