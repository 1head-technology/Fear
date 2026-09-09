import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import {
    createPasskeyCredential,
    getPasskeyCredential,
    isPasskeySupported,
} from "../src/auth/passkey.ts";

const originalGlobals = new Map();
let calls;
let response;
let credentialJson;

class AssertionResponse {}
class AttestationResponse {}

class Credential {
    constructor(value) {
        this.response = value;
    }

    static parseRequestOptionsFromJSON(options) {
        calls.push(["parseRequest", options]);
        return { ...options, challenge: new Uint8Array([1, 2, 3]) };
    }

    static parseCreationOptionsFromJSON(options) {
        calls.push(["parseCreation", options]);
        return { ...options, challenge: new Uint8Array([1, 2, 3]) };
    }

    toJSON() {
        return credentialJson;
    }
}

function setGlobal(name, value) {
    originalGlobals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { configurable: true, value });
}

beforeEach(() => {
    calls = [];
    credentialJson = { id: "credential", response: { signature: "AQID" } };
    response = new Credential(new AssertionResponse());
    setGlobal("window", { isSecureContext: true });
    setGlobal("PublicKeyCredential", Credential);
    setGlobal("AuthenticatorAssertionResponse", AssertionResponse);
    setGlobal("AuthenticatorAttestationResponse", AttestationResponse);
    setGlobal("navigator", {
        credentials: {
            async get(options) {
                calls.push(["get", options]);
                return response;
            },
            async create(options) {
                calls.push(["create", options]);
                return response;
            },
        },
    });
});

afterEach(() => {
    for (const [name, descriptor] of originalGlobals) {
        if (descriptor) {
            Object.defineProperty(globalThis, name, descriptor);
        } else {
            Reflect.deleteProperty(globalThis, name);
        }
    }
    originalGlobals.clear();
});

test("sign-in passes server options through the native parser and returns credential JSON", async () => {
    const options = { challenge: "AQID", rpId: "localhost", userVerification: "required" };
    const signal = new AbortController().signal;

    assert.equal(await getPasskeyCredential(options, signal), credentialJson);
    assert.deepEqual(calls, [
        ["parseRequest", options],
        ["get", { publicKey: { ...options, challenge: new Uint8Array([1, 2, 3]) }, signal }],
    ]);
});

test("registration uses create and preserves the serialized attestation", async () => {
    response = new Credential(new AttestationResponse());
    credentialJson = { id: "credential", response: { attestationObject: "AQID" } };
    const options = { challenge: "AQID", user: { id: "BAUG" } };

    assert.equal(await createPasskeyCredential(options), credentialJson);
    assert.equal(calls[0][0], "parseCreation");
    assert.equal(calls[1][0], "create");
    assert.deepEqual(calls[1][1].publicKey.user, options.user);
});

test("unsupported and insecure environments fail before prompting", async () => {
    globalThis.window.isSecureContext = false;
    assert.equal(isPasskeySupported(), false);
    await assert.rejects(getPasskeyCredential({ challenge: "AQID" }), { name: "NotSupportedError" });
    assert.deepEqual(calls, []);

    Reflect.deleteProperty(globalThis, "window");
    assert.equal(isPasskeySupported(), false);
});

test("missing native JSON support is detected", () => {
    Object.defineProperty(globalThis, "PublicKeyCredential", { configurable: true, value: class {} });
    assert.equal(isPasskeySupported(), false);
});

test("an already cancelled operation never prompts", async () => {
    const controller = new AbortController();
    controller.abort();

    await assert.rejects(getPasskeyCredential({ challenge: "AQID" }, controller.signal), { name: "AbortError" });
    assert.deepEqual(calls, []);
});

test("cancellation during the prompt prevents returning a credential", async () => {
    const controller = new AbortController();
    navigator.credentials.get = async () => {
        controller.abort();
        return response;
    };

    await assert.rejects(getPasskeyCredential({ challenge: "AQID" }, controller.signal), { name: "AbortError" });
});

test("null and wrong credential types cannot be sent for verification", async () => {
    response = null;
    await assert.rejects(getPasskeyCredential({ challenge: "AQID" }), { name: "NotAllowedError" });
    response = new Credential(new AssertionResponse());
    await assert.rejects(createPasskeyCredential({ challenge: "AQID" }), { name: "NotAllowedError" });
});

test("browser cancellation errors remain intact", async () => {
    const error = new DOMException("The operation was cancelled.", "NotAllowedError");
    navigator.credentials.get = async () => {
        throw error;
    };

    await assert.rejects(getPasskeyCredential({ challenge: "AQID" }), (actual) => actual === error);
});
