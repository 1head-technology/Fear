import { http } from "../http";
import type { Category, CreateCategoryRequest } from "./types";

export const categoriesApi = {
    async list(signal?: AbortSignal): Promise<Category[]> {
        const { data } = await http.get<Category[]>("/categories", { signal });
        return data;
    },

    async create(payload: CreateCategoryRequest, signal?: AbortSignal): Promise<Category> {
        const { data } = await http.post<Category>("/categories", payload, { signal });
        return data;
    },
};

export type { Category, CategoryType, CreateCategoryRequest } from "./types";
