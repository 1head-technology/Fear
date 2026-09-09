const DECIMAL_PATTERN = /^-?\d+(?:\.\d+)?$/;

export function isDecimalInput(value: string): boolean {
    return DECIMAL_PATTERN.test(value.trim());
}

function fractionLength(value: string): number {
    const separator = value.indexOf(".");

    return separator === -1 ? 0 : value.length - separator - 1;
}

function toScaled(value: string, scale: number): bigint {
    const negative = value.startsWith("-");
    const magnitude = negative ? value.slice(1) : value;
    const [whole = "", fraction = ""] = magnitude.split(".");
    const scaled = BigInt(whole + fraction.padEnd(scale, "0"));

    return negative ? -scaled : scaled;
}

function fromScaled(total: bigint, scale: number): string {
    const negative = total < 0n;
    const digits = (negative ? -total : total).toString().padStart(scale + 1, "0");
    const whole = digits.slice(0, digits.length - scale);
    const magnitude = scale === 0 ? whole : `${whole}.${digits.slice(digits.length - scale)}`;

    return negative ? `-${magnitude}` : magnitude;
}

/** Exact addition of decimal strings; amounts must never pass through a float. */
export function addDecimal(first: string, second: string): string {
    const left = first.trim();
    const right = second.trim();

    if (!isDecimalInput(left) || !isDecimalInput(right)) {
        throw new TypeError(`Cannot add ${JSON.stringify(first)} and ${JSON.stringify(second)}.`);
    }

    const scale = Math.max(fractionLength(left), fractionLength(right));

    return fromScaled(toScaled(left, scale) + toScaled(right, scale), scale);
}

export function sumDecimals(values: readonly string[]): string {
    return values.reduce((total, value) => addDecimal(total, value), "0");
}
