const DECIMAL_PATTERN = /^-?\d+(?:\.\d+)?$/;
const NEGATIVE_ZERO_PATTERN = /^-0(?:\.0+)?$/;

export interface MoneyFormatOptions {
    locale?: string | readonly string[];
    signDisplay?: Intl.NumberFormatOptions["signDisplay"];
}

const formatterCache = new Map<string, Intl.NumberFormat>();

function resolveLocales(locale: MoneyFormatOptions["locale"]): string | readonly string[] | undefined {
    if (locale !== undefined) {
        return locale;
    }

    if (typeof navigator === "undefined" || !Array.isArray(navigator.languages)) {
        return undefined;
    }

    return navigator.languages.length > 0 ? navigator.languages : [navigator.language];
}

function getFormatter(currency: string, options: MoneyFormatOptions): Intl.NumberFormat {
    const locales = resolveLocales(options.locale);
    const signDisplay = options.signDisplay ?? "auto";
    const key = `${String(locales)} ${currency} ${signDisplay}`;
    const cached = formatterCache.get(key);

    if (cached) {
        return cached;
    }

    const formatter = new Intl.NumberFormat(locales, { style: "currency", currency, signDisplay });
    formatterCache.set(key, formatter);

    return formatter;
}

function toFormattable(amount: string | number): string {
    if (typeof amount === "number") {
        if (!Number.isFinite(amount)) {
            throw new TypeError("Cannot format a non-numeric amount.");
        }

        return toFormattable(String(amount));
    }

    if (!DECIMAL_PATTERN.test(amount)) {
        throw new TypeError(`Cannot format ${JSON.stringify(amount)} as an amount.`);
    }

    return NEGATIVE_ZERO_PATTERN.test(amount) ? amount.slice(1) : amount;
}

export function formatMoney(
    amount: string | number,
    currency: string,
    options: MoneyFormatOptions = {},
): string {
    return getFormatter(currency, options).format(toFormattable(amount));
}
