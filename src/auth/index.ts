import { passkeyApi } from "../api/passkeys";
import type { AuthResponse } from "../api/auth";
import type { PasskeySummary } from "../api/passkeys";
import { assertPasskeySupported, createPasskeyCredential, getPasskeyCredential } from "./passkey";

export { isPasskeySupported } from "./passkey";

export async function signInWithPasskey(signal?: AbortSignal): Promise<AuthResponse> {
    assertPasskeySupported();
    signal?.throwIfAborted();

    const options = await passkeyApi.loginOptions(signal);
    const credential = await getPasskeyCredential(options.publicKey, signal);

    return passkeyApi.verifyLogin({ requestId: options.requestId, credential }, signal);
}

export async function registerPasskey(
    token: string,
    name: string,
    signal?: AbortSignal,
): Promise<PasskeySummary> {
    const trimmedName = name.trim();

    if (!trimmedName || trimmedName.length > 100) {
        throw new TypeError("Use a passkey name between 1 and 100 characters.");
    }

    assertPasskeySupported();
    signal?.throwIfAborted();

    const options = await passkeyApi.registrationOptions(token, signal);
    const credential = await createPasskeyCredential(options.publicKey, signal);

    return passkeyApi.verifyRegistration(token, {
        requestId: options.requestId,
        name: trimmedName,
        credential,
    }, signal);
}
