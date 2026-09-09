export type CategoryType = "INCOME" | "EXPENSE";

export interface Category {
    id: string;
    userId: string | null;
    name: string;
    type: CategoryType;
    system: boolean;
}

export interface CreateCategoryRequest {
    name: string;
    type: CategoryType;
}
