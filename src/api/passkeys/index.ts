import { http } from "../http";
import type { AuthResponse } from "../auth";
import type {
    PasskeyLoginRequest,
    PasskeyOptions,
    PasskeyRegistrationRequest,
    PasskeySummary,
} from "./types";

function authorization(token: string): { Authorization: string } {
    if (!token.trim()) {
        throw new TypeError("Sign in before managing passkeys.");
    }

    return { Authorization: `Bearer ${token}` };
}

export const passkeyApi = {
    async loginOptions(signal?: AbortSignal): Promise<PasskeyOptions<PublicKeyCredentialRequestOptionsJSON>> {
        const { data } = await http.post<PasskeyOptions<PublicKeyCredentialRequestOptionsJSON>>(
            "/auth/passkeys/options", undefined, { signal },
        );
        return data;
    },

    async verifyLogin(payload: PasskeyLoginRequest, signal?: AbortSignal): Promise<AuthResponse> {
        const { data } = await http.post<AuthResponse>("/auth/passkeys/verify", payload, { signal });
        return data;
    },

    async registrationOptions(
        token: string,
        signal?: AbortSignal,
    ): Promise<PasskeyOptions<PublicKeyCredentialCreationOptionsJSON>> {
        const { data } = await http.post<PasskeyOptions<PublicKeyCredentialCreationOptionsJSON>>(
            "/passkeys/register/options", undefined, { headers: authorization(token), signal },
        );
        return data;
    },

    async verifyRegistration(
        token: string,
        payload: PasskeyRegistrationRequest,
        signal?: AbortSignal,
    ): Promise<PasskeySummary> {
        const { data } = await http.post<PasskeySummary>(
            "/passkeys/register/verify", payload, { headers: authorization(token), signal },
        );
        return data;
    },

    async list(token: string, signal?: AbortSignal): Promise<PasskeySummary[]> {
        const { data } = await http.get<PasskeySummary[]>("/passkeys", {
            headers: authorization(token), signal,
        });
        return data;
    },

    async delete(token: string, id: string, signal?: AbortSignal): Promise<void> {
        await http.delete(`/passkeys/${encodeURIComponent(id)}`, {
            headers: authorization(token), signal,
        });
    },
};

export type { PasskeyLoginRequest, PasskeyOptions, PasskeyRegistrationRequest, PasskeySummary } from "./types";
