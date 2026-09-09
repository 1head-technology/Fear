export function isPasskeySupported(): boolean {
    return typeof window !== "undefined"
        && window.isSecureContext
        && typeof PublicKeyCredential !== "undefined"
        && typeof navigator.credentials?.create === "function"
        && typeof navigator.credentials.get === "function"
        && typeof PublicKeyCredential.parseCreationOptionsFromJSON === "function"
        && typeof PublicKeyCredential.parseRequestOptionsFromJSON === "function"
        && typeof PublicKeyCredential.prototype.toJSON === "function";
}

export function assertPasskeySupported(): void {
    if (!isPasskeySupported()) {
        throw new DOMException(
            "Passkeys require a supported browser and a secure connection. Try another browser or sign in with your password.",
            "NotSupportedError",
        );
    }
}

export async function createPasskeyCredential(
    options: PublicKeyCredentialCreationOptionsJSON,
    signal?: AbortSignal,
): Promise<RegistrationResponseJSON> {
    assertPasskeySupported();
    signal?.throwIfAborted();

    const credential = await navigator.credentials.create({
        publicKey: PublicKeyCredential.parseCreationOptionsFromJSON(options),
        signal,
    });

    signal?.throwIfAborted();

    if (!(credential instanceof PublicKeyCredential)
        || !(credential.response instanceof AuthenticatorAttestationResponse)) {
        throw new DOMException("No passkey was created. Please try again.", "NotAllowedError");
    }

    return credential.toJSON() as RegistrationResponseJSON;
}

export async function getPasskeyCredential(
    options: PublicKeyCredentialRequestOptionsJSON,
    signal?: AbortSignal,
): Promise<AuthenticationResponseJSON> {
    assertPasskeySupported();
    signal?.throwIfAborted();

    const credential = await navigator.credentials.get({
        publicKey: PublicKeyCredential.parseRequestOptionsFromJSON(options),
        signal,
    });

    signal?.throwIfAborted();

    if (!(credential instanceof PublicKeyCredential)
        || !(credential.response instanceof AuthenticatorAssertionResponse)) {
        throw new DOMException("No passkey was selected. Please try again.", "NotAllowedError");
    }

    return credential.toJSON() as AuthenticationResponseJSON;
}
