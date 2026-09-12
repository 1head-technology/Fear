<template>
    <BaseSheet
        :open="open"
        :title="pickerTitle"
        title-id="transaction-category-picker-title"
        initial-focus="#transaction-category-search"
        @close="emit('close')"
    >
        <div class="category-picker">
            <BaseInput
                id="transaction-category-search"
                v-model="query"
                label="Search categories"
                name="categorySearch"
                type="search"
                autocomplete="off"
                placeholder="Search by name"
            />

            <div
                v-if="results.length > 0"
                class="category-results"
                role="list"
                :aria-label="pickerTitle"
            >
                <button
                    v-for="category in results"
                    :key="category.id"
                    type="button"
                    class="category-option"
                    :class="{ 'is-selected': category.id === selectedCategoryId }"
                    :aria-pressed="category.id === selectedCategoryId"
                    @click="emit('select', category.id)"
                >
                    <span>{{ category.name }}</span>
                    <Check
                        v-if="category.id === selectedCategoryId"
                        :size="19"
                        :stroke-width="2.2"
                        aria-hidden="true"
                    />
                </button>
            </div>

            <div
                v-else
                class="empty-results"
                role="status"
            >
                <SearchX
                    :size="24"
                    :stroke-width="1.8"
                    aria-hidden="true"
                />
                <p>No categories match “{{ query.trim() }}”.</p>
                <button
                    type="button"
                    class="clear-search"
                    @click="clearSearch"
                >
                    Clear search
                </button>
            </div>
        </div>
    </BaseSheet>
</template>

<script setup lang="ts">
    import { computed, ref, watch } from "vue";
    import { Check, SearchX } from "@lucide/vue";
    import type { Category, CategoryType } from "../../api/categories";
    import { searchTransactionCategories } from "../../utils/transactions";
    import BaseInput from "../base/BaseInput.vue";
    import BaseSheet from "../base/BaseSheet.vue";

    const props = defineProps<{
        open: boolean;
        type: CategoryType;
        categories: Category[];
        selectedCategoryId: string;
    }>();

    const emit = defineEmits<{
        close: [];
        select: [categoryId: string];
    }>();

    const query = ref("");
    const typeName = computed(() => props.type.toLowerCase());
    const pickerTitle = computed(() => `Choose ${typeName.value} category`);
    const results = computed(() => searchTransactionCategories(
        props.categories,
        props.type,
        query.value,
    ));

    function clearSearch(): void {
        query.value = "";
        document.querySelector<HTMLInputElement>("#transaction-category-search")?.focus();
    }

    watch(() => props.open, (open) => {
        if (open) {
            query.value = "";
        }
    });
</script>

<style scoped lang="scss">
    @use "../../theme/layout" as *;

    .category-picker {
        display: grid;
        gap: 18px;
        padding-bottom: env(safe-area-inset-bottom);
    }

    .category-results {
        display: grid;
        gap: 4px;
        max-height: min(52dvh, 430px);
        padding: 5px;
        overflow-y: auto;
        border-radius: var(--app-radius-xl);
        background: var(--app-sunken);
        scrollbar-color: var(--app-skeleton) transparent;
    }

    .category-option {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        min-height: 52px;
        padding: 12px 14px;
        border: 0;
        border-radius: var(--app-radius-md);
        background: transparent;
        color: var(--app-text);
        font: inherit;
        font-weight: 600;
        text-align: left;
        transition: background 120ms var(--app-ease), color 120ms var(--app-ease);
    }

    .category-option:hover,
    .category-option.is-selected {
        background: var(--app-card);
    }

    .category-option.is-selected {
        color: var(--color-primary);
        box-shadow: var(--app-shadow-float);
    }

    .empty-results {
        display: grid;
        justify-items: center;
        gap: 10px;
        padding: 36px 20px;
        border-radius: var(--app-radius-xl);
        background: var(--app-sunken);
        color: var(--app-text-muted);
        text-align: center;
    }

    .empty-results p {
        margin: 0;
        overflow-wrap: anywhere;
    }

    .clear-search {
        min-height: 44px;
        padding: 0 12px;
        border: 0;
        border-radius: var(--app-radius-md);
        background: transparent;
        color: var(--color-primary);
        font-weight: 650;
    }

    @include reduced-motion {
        .category-option {
            transition: none;
        }
    }
</style>
