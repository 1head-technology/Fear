<template>
    <BaseSheet
        :open="open"
        title="Choose account"
        title-id="transaction-account-picker-title"
        initial-focus=".account-option[aria-pressed='true']"
        @close="emit('close')"
    >
        <div
            class="account-options"
            role="list"
            aria-label="Accounts"
        >
            <button
                v-for="account in accounts"
                :key="account.id"
                type="button"
                class="account-option"
                :class="{ 'is-selected': account.id === selectedAccountId }"
                :aria-pressed="account.id === selectedAccountId"
                @click="emit('select', account.id)"
            >
                <span>
                    <strong>{{ account.name }}</strong>
                    <small>{{ accountTypeLabel(account.type) }} · {{ account.currency }}</small>
                </span>
                <Check
                    v-if="account.id === selectedAccountId"
                    :size="19"
                    :stroke-width="2.2"
                    aria-hidden="true"
                />
            </button>
        </div>
    </BaseSheet>
</template>

<script setup lang="ts">
    import { Check } from "@lucide/vue";
    import type { Account } from "../../api/accounts";
    import { accountTypeLabel } from "../../utils/accounts";
    import BaseSheet from "../base/BaseSheet.vue";

    defineProps<{
        open: boolean;
        accounts: Account[];
        selectedAccountId: string;
    }>();

    const emit = defineEmits<{
        close: [];
        select: [accountId: string];
    }>();
</script>

<style scoped lang="scss">
    @use "../../theme/layout" as *;

    .account-options {
        display: grid;
        gap: 4px;
        padding: 5px;
        border-radius: var(--app-radius-xl);
        background: var(--app-sunken);
    }

    .account-option {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        min-height: 64px;
        padding: 12px 14px;
        border: 0;
        border-radius: var(--app-radius-md);
        background: transparent;
        color: var(--app-text);
        font: inherit;
        text-align: left;
        transition: background 120ms var(--app-ease), color 120ms var(--app-ease);
    }

    .account-option:hover,
    .account-option.is-selected {
        background: var(--app-card);
    }

    .account-option.is-selected {
        color: var(--color-primary);
        box-shadow: var(--app-shadow-float);
    }

    .account-option > span {
        display: grid;
        min-width: 0;
        gap: 3px;
    }

    .account-option strong,
    .account-option small {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .account-option strong {
        font-size: var(--app-text-base);
        font-weight: 650;
    }

    .account-option small {
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
        font-weight: 500;
    }

    .account-option svg {
        flex: 0 0 auto;
    }

    @include reduced-motion {
        .account-option {
            transition: none;
        }
    }
</style>
