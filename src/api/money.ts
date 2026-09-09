export function toDecimalString(value: number | string): string {
    if (typeof value === "string") {
        return value;
    }

    if (!Number.isFinite(value)) {
        throw new TypeError("Received a non-numeric monetary value from the backend.");
    }

    return String(value);
}
