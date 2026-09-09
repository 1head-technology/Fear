import assert from "node:assert/strict";
import { test } from "node:test";
import { inertTargets, overlayZIndex, topLayer } from "../src/composables/useOverlayStack.ts";

/** Stands in for a DOM branch: contains itself and anything it was given as a descendant. */
function branch(name, descendants = []) {
    const owned = new Set([name, ...descendants]);
    return { name, contains: (node) => owned.has(node) };
}

test("an empty stack has no top layer to dispatch to", () => {
    assert.equal(topLayer([]), undefined);
});

test("the last layer acquired is the one that receives Escape and Back", () => {
    assert.equal(topLayer(["sheet"]), "sheet");
    assert.equal(topLayer(["sheet", "confirm"]), "confirm");
});

test("the branch holding the top overlay is left interactive", () => {
    const app = branch("app");
    const sheet = branch("sheet-scrim", ["panel"]);

    const targets = inertTargets([app, sheet], "sheet-scrim");

    assert.deepEqual(targets.map((entry) => entry.name), ["app"]);
});

test("an overlay nested below a direct child of body still keeps its branch interactive", () => {
    const app = branch("app");
    const host = branch("overlay-host", ["confirm-scrim"]);

    const targets = inertTargets([app, host], "confirm-scrim");

    assert.deepEqual(targets.map((entry) => entry.name), ["app"]);
});

test("a lower overlay goes inert while a higher one is open", () => {
    const app = branch("app");
    const sheet = branch("sheet-scrim");
    const confirm = branch("confirm-scrim");

    const targets = inertTargets([app, sheet, confirm], "confirm-scrim");

    assert.deepEqual(targets.map((entry) => entry.name), ["app", "sheet-scrim"]);
});

test("nothing is left interactive when no branch holds the top root", () => {
    const app = branch("app");

    assert.deepEqual(inertTargets([app], "detached").map((entry) => entry.name), ["app"]);
});

test("overlays stack above the sticky header and the floating tab bar", () => {
    const header = 10;
    const navigation = 20;

    assert.ok(overlayZIndex(0) > navigation);
    assert.ok(overlayZIndex(0) > header);
    assert.equal(overlayZIndex(0), 40);
});

test("each nested overlay is raised above the one beneath it", () => {
    assert.equal(overlayZIndex(1), 50);
    assert.equal(overlayZIndex(2), 60);
    assert.ok(overlayZIndex(2) > overlayZIndex(1));
});

test("a layer that has not been acquired resolves to the base index", () => {
    assert.equal(overlayZIndex(-1), 40);
});
