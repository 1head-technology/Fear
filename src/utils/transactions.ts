import type { Category, CategoryType } from "../api/categories";
import { isDecimalInput } from "./decimal";

export function isPositiveTransactionAmount(value: string): boolean {
    const amount = value.trim();

    return isDecimalInput(amount) && !amount.startsWith("-") && /[1-9]/.test(amount);
}

export function localDateValue(date: Date = new Date()): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

export function categoriesForType(
    categories: readonly Category[],
    type: CategoryType,
): Category[] {
    return categories.filter((category) => category.type === type);
}

const categoryCollator = new Intl.Collator(undefined, {
    numeric: true,
    sensitivity: "base",
});

export function searchTransactionCategories(
    categories: readonly Category[],
    type: CategoryType,
    query: string,
): Category[] {
    const normalizedQuery = query.trim().toLocaleLowerCase();

    return categoriesForType(categories, type)
        .filter((category) => category.name.toLocaleLowerCase().includes(normalizedQuery))
        .sort((first, second) => categoryCollator.compare(first.name, second.name));
}

const longDateFormatter = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "long", year: "numeric" });

export function formatLongDate(date: string): string {
    return longDateFormatter.format(new Date(`${date}T12:00:00`));
}
