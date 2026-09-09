import axios from "axios";
import { ApiError, normalizeApiError } from "./error";

export function configureHttpAuth(getToken: () => string | null, clearSession: () => void): () => void {
    const requestInterceptor = http.interceptors.request.use((config) => {
        const token = getToken();
        const isBackendRequest = config.baseURL === http.defaults.baseURL
            && !/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(config.url ?? "");

        if (isBackendRequest && token && !config.headers.has("Authorization")) {
            config.headers.set("Authorization", `Bearer ${token}`);
        }

        return config;
    });
    const responseInterceptor = http.interceptors.response.use(undefined, (error: unknown) => {
        const cause = error instanceof ApiError ? error.cause : error;

        if (axios.isAxiosError(cause) && cause.response?.status === 401) {
            const token = getToken();

            if (token && cause.config?.headers.get("Authorization") === `Bearer ${token}`) {
                clearSession();
            }
        }

        return Promise.reject(error);
    });

    return () => {
        http.interceptors.request.eject(requestInterceptor);
        http.interceptors.response.eject(responseInterceptor);
    };
}

export const http = axios.create({
    baseURL: import.meta.env?.VITE_API_BASE_URL?.trim() || "/api/v1",
    timeout: 15_000,
    headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
    },
});

http.interceptors.response.use(
    (response) => response,
    (error: unknown) => Promise.reject(normalizeApiError(error)),
);
