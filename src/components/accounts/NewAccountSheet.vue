<template>
    <BaseSheet
        :open="open"
        title="Add account"
        title-id="new-account-title"
        @close="emit('close')"
    >
        <BaseForm
            :busy="busy"
            :submit-error="submitError"
            :validate="validateAccount"
            @submit="handleSubmit"
        >
            <template #default="{ errors, clearError }">
                <BaseInput
                    id="account-name"
                    v-model="form.name"
                    label="Account name"
                    name="name"
                    autocomplete="off"
                    required
                    placeholder="Everyday"
                    :error="errors.name"
                    @input="clearError('name')"
                />

                <BaseSelectInput
                    id="account-type"
                    v-model="form.type"
                    label="Account type"
                    name="type"
                >
                    <option
                        v-for="type in accountTypes"
                        :key="type"
                        :value="type"
                    >
                        {{ accountTypeLabel(type) }}
                    </option>
                </BaseSelectInput>

                <BaseSelectInput
                    id="account-currency"
                    v-model="form.currency"
                    label="Account currency"
                    name="currency"
                    hint="Balances stay grouped by currency; nothing is converted."
                >
                    <option
                        v-for="currency in currencies"
                        :key="currency.code"
                        :value="currency.code"
                    >
                        {{ currency.code }} — {{ currency.name }}
                    </option>
                </BaseSelectInput>

                <BaseInput
                    id="account-initial-balance"
                    v-model="form.initialBalance"
                    label="Starting balance"
                    name="initialBalance"
                    inputmode="decimal"
                    autocomplete="off"
                    :spellcheck="false"
                    required
                    placeholder="0"
                    hint="Enter the balance shown in this account today."
                    :error="errors.initialBalance"
                    @input="clearError('initialBalance')"
                />
            </template>

            <template #actions>
                <BaseButton
                    class="submit-button"
                    type="submit"
                    :disabled="busy"
                >
                    {{ busy ? "Adding account…" : "Add account" }}
                </BaseButton>
                <span
                    class="sr-only"
                    role="status"
                >{{ busy ? "Adding your account." : "" }}</span>
            </template>
        </BaseForm>
    </BaseSheet>
</template>

<script setup lang="ts">
    import { reactive, watch } from "vue";
    import BaseButton from "../base/BaseButton.vue";
    import BaseForm from "../base/BaseForm.vue";
    import BaseInput from "../base/BaseInput.vue";
    import BaseSelectInput from "../base/BaseSelectInput.vue";
    import BaseSheet from "../base/BaseSheet.vue";
    import type { AccountType, CreateAccountRequest } from "../../api/accounts";
    import { ACCOUNT_TYPES, accountTypeLabel } from "../../utils/accounts";
    import { getBrowserCurrencyOptions } from "../../utils/currency";
    import { isDecimalInput } from "../../utils/decimal";

    const props = defineProps<{
        open: boolean;
        busy: boolean;
        submitError: string;
        defaultCurrency: string;
    }>();

    const emit = defineEmits<{
        close: [];
        submit: [payload: CreateAccountRequest];
    }>();

    const accountTypes = ACCOUNT_TYPES;
    const currencies = getBrowserCurrencyOptions(props.defaultCurrency);

    const form = reactive({
        name: "",
        type: "CHECKING" as AccountType,
        currency: props.defaultCurrency,
        initialBalance: "0",
    });

    function validateAccount(): Record<string, string> {
        return {
            name: form.name.trim() ? "" : "Enter a name for this account.",
            initialBalance: isValidStartingBalance()
                ? ""
                : "Enter zero or a positive amount, like 1250.50.",
        };
    }

    function isValidStartingBalance(): boolean {
        const value = form.initialBalance.trim();

        return isDecimalInput(value) && !value.startsWith("-");
    }

    function handleSubmit(): void {
        emit("submit", {
            name: form.name.trim(),
            type: form.type,
            currency: form.currency,
            initialBalance: form.initialBalance.trim(),
        });
    }

    watch(() => props.open, (open) => {
        if (open) {
            form.name = "";
            form.type = "CHECKING";
            form.currency = props.defaultCurrency;
            form.initialBalance = "0";
        }
    });
</script>

<style scoped>
    .submit-button {
        margin-top: 28px;
    }
</style>
