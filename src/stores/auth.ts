import { computed, onScopeDispose, ref } from "vue";
import { defineStore } from "pinia";
import { authApi, type AuthResponse, type LoginRequest, type SignupRequest, type User } from "../api/auth";
import { signInWithPasskey } from "../auth";
import { configureHttpAuth } from "../api/http";

const STORAGE_KEY = "fear.auth.token";

function readToken(): string | null {
    try {
        return localStorage.getItem(STORAGE_KEY)?.trim() || null;
    }
    catch {
        return null;
    }
}

function persistToken(token: string | null): void {
    try {
        if (token) {
            localStorage.setItem(STORAGE_KEY, token);
        }
        else {
            localStorage.removeItem(STORAGE_KEY);
        }
    }
    catch {
        // Keep the in-memory session when storage is unavailable.
    }
}

export const useAuthStore = defineStore("auth", () => {
    const token = ref<string | null>(readToken());
    const user = ref<User | null>(null);
    const isSubmitting = ref(false);
    const isAuthenticated = computed(() => token.value !== null && user.value !== null);

    const isRestoring = ref(false);
    const restorationError = ref("");
    let restoration: Promise<void> | null = null;
    let sessionVersion = 0;

    function clearSession(): void {
        sessionVersion += 1;
        token.value = null;
        user.value = null;
        restorationError.value = "";
        persistToken(null);
    }

    function completeAuthentication(response: AuthResponse): void {
        sessionVersion += 1;
        restorationError.value = "";
        token.value = response.token;
        persistToken(response.token);
        user.value = response.user;
    }

    onScopeDispose(configureHttpAuth(() => token.value, clearSession));

    function restoreSession(): Promise<void> {
        if (restoration) {
            return restoration;
        }

        if (!token.value || user.value) {
            return Promise.resolve();
        }

        const version = sessionVersion;
        isRestoring.value = true;
        restorationError.value = "";
        restoration = authApi.me().then((restoredUser) => {
            if (version === sessionVersion) {
                user.value = restoredUser;
            }
        }).catch(() => {
            if (version === sessionVersion) {
                restorationError.value = "Your saved sign-in couldn't be verified. Try again.";
            }
        }).finally(() => {
            isRestoring.value = false;
            restoration = null;
        });

        return restoration;
    }

    async function signup(payload: SignupRequest): Promise<void> {
        if (isSubmitting.value) {
            throw new Error("Account creation is already in progress.");
        }

        isSubmitting.value = true;

        try {
            const response = await authApi.signup(payload);
            completeAuthentication(response);
        }
        finally {
            isSubmitting.value = false;
        }
    }

    async function login(payload: LoginRequest): Promise<void> {
        if (isSubmitting.value) {
            throw new Error("Sign-in is already in progress.");
        }

        isSubmitting.value = true;

        try {
            const response = await authApi.login(payload);
            completeAuthentication(response);
        }
        finally {
            isSubmitting.value = false;
        }
    }

    async function loginWithPasskey(signal?: AbortSignal): Promise<void> {
        if (isSubmitting.value) {
            throw new Error("Sign-in is already in progress.");
        }

        isSubmitting.value = true;

        try {
            const response = await signInWithPasskey(signal);
            completeAuthentication(response);
        }
        finally {
            isSubmitting.value = false;
        }
    }

    return {
        token,
        user,
        isSubmitting,
        isAuthenticated,
        isRestoring,
        restorationError,
        signup,
        login,
        loginWithPasskey,
        restoreSession,
        clearSession,
    };
});
