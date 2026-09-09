import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { accountsApi } from "../src/api/accounts/index.ts";
import { ApiError } from "../src/api/error.ts";
import { installHttpStub } from "./api-stub.mjs";

const accountPayload = {
    id: "acc-1",
    userId: "user-1",
    name: "Everyday",
    type: "CHECKING",
    initialBalance: 1250.5,
    currency: "EUR",
};

let stub;

beforeEach(() => {
    stub = installHttpStub();
});

test("listing accounts reads the collection and returns amounts as strings", async () => {
    stub.reply([accountPayload]);

    const accounts = await accountsApi.list();

    assert.equal(stub.requests[0].method, "get");
    assert.equal(stub.requests[0].url, "/accounts");
    assert.deepEqual(accounts, [{ ...accountPayload, initialBalance: "1250.5" }]);
});

test("creating an account posts the payload unchanged", async () => {
    stub.reply(accountPayload, 201);
    const request = { name: "Everyday", type: "CHECKING", initialBalance: "1250.55", currency: "EUR" };

    const account = await accountsApi.create(request);

    assert.equal(stub.requests[0].method, "post");
    assert.equal(stub.requests[0].url, "/accounts");
    assert.deepEqual(JSON.parse(stub.requests[0].data), request);
    assert.equal(account.initialBalance, "1250.5");
});

test("a balance of zero survives as a real value rather than an empty one", async () => {
    stub.reply({ accountId: "acc-1", balance: 0, currency: "EUR" });

    const balance = await accountsApi.balance("acc-1");

    assert.equal(stub.requests[0].url, "/accounts/acc-1/balance");
    assert.deepEqual(balance, { accountId: "acc-1", balance: "0", currency: "EUR" });
});

test("account ids are escaped into the path", async () => {
    stub.reply({ accountId: "a/b", balance: 1, currency: "EUR" });

    await accountsApi.balance("a/b");

    assert.equal(stub.requests[0].url, "/accounts/a%2Fb/balance");
});

test("updating an account patches only the supplied fields", async () => {
    stub.reply(accountPayload);

    await accountsApi.update("acc-1", { name: "Renamed" });

    assert.equal(stub.requests[0].method, "patch");
    assert.equal(stub.requests[0].url, "/accounts/acc-1");
    assert.deepEqual(JSON.parse(stub.requests[0].data), { name: "Renamed" });
});

test("deleting an account resolves without a body", async () => {
    stub.reply(null, 204);

    assert.equal(await accountsApi.delete("acc-1"), undefined);
    assert.equal(stub.requests[0].method, "delete");
    assert.equal(stub.requests[0].url, "/accounts/acc-1");
});

test("a missing account surfaces the backend message as an ApiError", async () => {
    stub.reply({ status: 400, error: "Bad Request", message: "Account not found: acc-9" }, 400);

    await assert.rejects(accountsApi.balance("acc-9"), (error) => {
        assert.ok(error instanceof ApiError);
        assert.equal(error.status, 400);
        assert.equal(error.message, "Account not found: acc-9");
        return true;
    });
});
