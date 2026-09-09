export interface PasskeyOptions<T> {
    requestId: string;
    publicKey: T;
}

export interface PasskeySummary {
    id: string;
    name: string;
    createdAt: string;
    lastUsedAt: string | null;
}

export interface PasskeyLoginRequest {
    requestId: string;
    credential: AuthenticationResponseJSON;
}

export interface PasskeyRegistrationRequest {
    requestId: string;
    name: string;
    credential: RegistrationResponseJSON;
}
