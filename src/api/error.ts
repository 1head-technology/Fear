import axios from "axios";

export class ApiError extends Error {
    readonly status: number;
    readonly code: string | undefined;

    constructor(status: number, message: string, code?: string, cause?: unknown) {
        super(message, { cause });
        this.name = "ApiError";
        this.status = status;
        this.code = code;
    }
}

export function normalizeApiError(error: unknown): unknown {
    if (axios.isCancel(error) || !axios.isAxiosError<unknown>(error)) {
        return error;
    }

    const data = error.response?.data;
    let message = error.message;

    if (
        typeof data === "object"
        && data !== null
        && "message" in data
        && typeof data.message === "string"
        && data.message.trim() !== ""
    ) {
        message = data.message;
    }

    return new ApiError(error.response?.status ?? 0, message, error.code, error);
}
