import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { categoriesApi } from "../src/api/categories/index.ts";
import { ApiError } from "../src/api/error.ts";
import { installHttpStub } from "./api-stub.mjs";

const systemCategory = {
    id: "cat-sys",
    userId: null,
    name: "Groceries",
    type: "EXPENSE",
    system: true,
};

const ownCategory = {
    id: "cat-1",
    userId: "user-1",
    name: "Side project",
    type: "INCOME",
    system: false,
};

let stub;

beforeEach(() => {
    stub = installHttpStub();
});

test("listing categories returns system and personal entries in one collection", async () => {
    stub.reply([systemCategory, ownCategory]);

    const categories = await categoriesApi.list();

    assert.equal(stub.requests[0].method, "get");
    assert.equal(stub.requests[0].url, "/categories");
    assert.deepEqual(categories, [systemCategory, ownCategory]);
});

test("a system category keeps its null owner rather than being dropped or defaulted", async () => {
    stub.reply([systemCategory]);

    const [category] = await categoriesApi.list();

    assert.equal(category.userId, null);
    assert.equal(category.system, true);
});

test("creating a category posts the payload unchanged", async () => {
    stub.reply(ownCategory, 201);
    const request = { name: "Side project", type: "INCOME" };

    const category = await categoriesApi.create(request);

    assert.equal(stub.requests[0].method, "post");
    assert.equal(stub.requests[0].url, "/categories");
    assert.deepEqual(JSON.parse(stub.requests[0].data), request);
    assert.deepEqual(category, ownCategory);
});

test("a rejected category surfaces the backend validation message", async () => {
    stub.reply({ status: 400, error: "Validation Failed", message: "must not be blank" }, 400);

    await assert.rejects(categoriesApi.create({ name: "", type: "EXPENSE" }), (error) => {
        assert.ok(error instanceof ApiError);
        assert.equal(error.status, 400);
        assert.equal(error.message, "must not be blank");
        return true;
    });
});
