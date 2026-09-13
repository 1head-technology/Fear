<template>
    <BaseSheet
        :open="open"
        :title="isTransfer ? 'Delete transfer?' : 'Delete transaction?'"
        title-id="delete-transaction-title"
        @close="close"
    >
        <p class="delete-description">
            <template v-if="isTransfer">
                This permanently removes both linked entries and changes the balances of both accounts.
            </template>
            <template v-else>
                This permanently removes the transaction and changes the account balance.
            </template>
        </p>
        <p
            v-if="error"
            class="delete-error"
            role="alert"
        >
            {{ error }}
        </p>
        <div class="delete-actions">
            <BaseButton
                type="button"
                variant="danger"
                :disabled="busy"
                @click="emit('confirm')"
            >
                {{ busy ? "Deleting…" : isTransfer ? "Delete transfer" : "Delete transaction" }}
            </BaseButton>
            <BaseButton
                type="button"
                variant="ghost"
                :disabled="busy"
                @click="close"
            >
                Cancel
            </BaseButton>
        </div>
    </BaseSheet>
</template>

<script setup lang="ts">
    import BaseButton from "../base/BaseButton.vue";
    import BaseSheet from "../base/BaseSheet.vue";

    const props = defineProps<{
        open: boolean;
        isTransfer: boolean;
        busy: boolean;
        error: string;
    }>();

    const emit = defineEmits<{
        close: [];
        confirm: [];
    }>();

    function close(): void {
        if (!props.busy) {
            emit("close");
        }
    }
</script>

<style scoped>
    .delete-description {
        margin: 0;
        color: var(--app-text-muted);
        font-size: var(--app-text-base);
        line-height: 1.55;
    }

    .delete-error {
        margin: 18px 0 0;
        padding: 14px;
        border-radius: var(--app-radius-lg);
        background: var(--color-danger-background);
        color: var(--color-danger-foreground);
        line-height: 1.5;
    }

    .delete-actions {
        display: grid;
        gap: 8px;
        margin-top: 24px;
    }
</style>
