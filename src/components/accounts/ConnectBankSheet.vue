<template>
    <BaseSheet
        :open="open"
        :title="reconnectBank ? `Reconnect ${reconnectBank}` : 'Connect a bank'"
        title-id="connect-bank-title"
        @close="emit('close')"
    >
        <p
            v-if="reconnectBank"
            class="sheet-lead"
        >
            Approve access again to resume updates. Your existing accounts and transactions stay linked; nothing is imported twice.
        </p>
        <ol
            v-else
            class="steps"
            aria-label="How connecting works"
        >
            <li>Choose your bank</li>
            <li>Approve access in your bank’s app or website</li>
            <li>We import your accounts and completed transactions</li>
        </ol>

        <BaseForm
            :busy="connecting"
            :submit-error="submitError"
            :validate="validate"
            @submit="connect"
        >
            <template #default="{ errors, clearError }">
                <BaseSelectInput
                    id="bank-country"
                    v-model="country"
                    label="Bank country"
                    @change="loadBanks()"
                >
                    <option
                        v-for="option in countries"
                        :key="option.code"
                        :value="option.code"
                    >
                        {{ option.name }}
                    </option>
                </BaseSelectInput>

                <BaseSelectInput
                    id="bank-name"
                    v-model="bankName"
                    label="Bank"
                    :disabled="bankStatus !== 'ready' || !banks.length"
                    :hint="bankHint"
                    :error="bankStatus === 'error' ? bankError : errors.bank"
                    @change="clearError('bank')"
                >
                    <option
                        value=""
                        disabled
                    >
                        {{ bankPlaceholder }}
                    </option>
                    <option
                        v-for="bank in banks"
                        :key="bank.name"
                        :value="bank.name"
                    >
                        {{ bank.name }}
                    </option>
                </BaseSelectInput>
                <BaseButton
                    v-if="bankStatus === 'error'"
                    type="button"
                    variant="secondary"
                    size="small"
                    @click="loadBanks(bankName)"
                >
                    Try loading banks again
                </BaseButton>

                <BaseSelectInput
                    id="bank-psu"
                    v-model="psuType"
                    label="Account type"
                >
                    <option value="personal">
                        Personal
                    </option>
                    <option value="business">
                        Business
                    </option>
                </BaseSelectInput>
            </template>

            <template #actions>
                <p
                    v-if="selectedBank"
                    class="access-note"
                >
                    You’ll sign in to {{ selectedBank.name }} to approve access. Access lasts {{ consentDuration }}, and you can disconnect at any time.
                </p>
                <BaseButton
                    class="submit-button"
                    type="submit"
                    :disabled="connecting || bankStatus !== 'ready'"
                >
                    {{ connecting ? "Opening your bank…" : "Continue to your bank" }}
                </BaseButton>
                <span
                    class="sr-only"
                    role="status"
                >{{ statusAnnouncement }}</span>
            </template>
        </BaseForm>
    </BaseSheet>
</template>

<script setup lang="ts">
    import { computed, ref, watch } from "vue";
    import { bankingApi, type Bank } from "../../api/banking";
    import { useAuthStore } from "../../stores/auth";
    import {
        bankCountries,
        bankingOwnerKey,
        browserBankCountry,
        countryName,
        describeBankingError,
    } from "../../utils/banking";
    import BaseButton from "../base/BaseButton.vue";
    import BaseForm from "../base/BaseForm.vue";
    import BaseSelectInput from "../base/BaseSelectInput.vue";
    import BaseSheet from "../base/BaseSheet.vue";

    const props = defineProps<{
        open: boolean;
        reconnectBank?: string;
        reconnectCountry?: string;
    }>();

    const emit = defineEmits<{
        close: [];
    }>();

    const auth = useAuthStore();
    const collator = new Intl.Collator(undefined, { sensitivity: "base" });
    const countries = bankCountries
        .map((code) => ({ code, name: countryName(code) }))
        .sort((first, second) => collator.compare(first.name, second.name));

    const country = ref(browserBankCountry());
    const bankName = ref("");
    const psuType = ref("personal");
    const banks = ref<Bank[]>([]);
    const bankStatus = ref<"loading" | "ready" | "error">("loading");
    const bankError = ref("");
    const connecting = ref(false);
    const submitError = ref("");
    let latestRequest = 0;

    const selectedBank = computed(() => banks.value.find((bank) => bank.name === bankName.value));

    const consentDuration = computed(() => {
        const seconds = selectedBank.value?.maximumConsentValidity ?? 0;
        const days = Math.min(180, Math.floor(seconds / 86400));

        return days === 1 ? "1 day" : `${days} days`;
    });

    const bankPlaceholder = computed(() => {
        if (bankStatus.value === "loading") {
            return "Finding banks…";
        }

        if (bankStatus.value === "error") {
            return "Banks couldn’t load";
        }

        return banks.value.length ? "Choose your bank" : "No banks available";
    });

    const bankHint = computed(() => {
        if (bankStatus.value !== "ready") {
            return undefined;
        }

        if (!banks.value.length) {
            return "No banks are available for this country. Try another one.";
        }

        const count = banks.value.length === 1 ? "1 bank" : `${banks.value.length} banks`;

        return `${count} available.`;
    });

    const statusAnnouncement = computed(() => {
        if (connecting.value) {
            return "Opening your bank.";
        }

        if (bankStatus.value === "loading") {
            return "Finding banks.";
        }

        return "";
    });

    async function loadBanks(preferred = ""): Promise<void> {
        const request = ++latestRequest;

        banks.value = [];
        bankName.value = "";
        bankError.value = "";
        bankStatus.value = "loading";

        try {
            const result = await bankingApi.banks(country.value);

            if (request !== latestRequest) {
                return;
            }

            banks.value = [...result].sort((first, second) => collator.compare(first.name, second.name));
            bankName.value = result.some((bank) => bank.name === preferred) ? preferred : "";
            bankStatus.value = "ready";
        }
        catch (cause) {
            if (request !== latestRequest) {
                return;
            }

            bankError.value = describeBankingError(
                cause,
                "We couldn’t load the bank list. Try again in a moment.",
            );
            bankStatus.value = "error";
        }
    }

    function validate(): Record<string, string> {
        return {
            bank: selectedBank.value ? "" : "Choose your bank to continue.",
        };
    }

    async function connect(): Promise<void> {
        if (connecting.value || !selectedBank.value) {
            return;
        }

        connecting.value = true;
        submitError.value = "";

        try {
            sessionStorage.setItem(bankingOwnerKey, auth.user!.id);
            const result = await bankingApi.connect(selectedBank.value, psuType.value);
            const url = new URL(result.url);
            const isLocal = url.protocol === "http:" && url.hostname === "localhost";

            if (url.protocol !== "https:" && !isLocal) {
                throw new Error("Invalid bank URL");
            }

            window.location.assign(url.href);
        }
        catch (cause) {
            submitError.value = describeBankingError(cause);
            connecting.value = false;
        }
    }

    watch(() => props.open, (open) => {
        if (!open) {
            return;
        }

        const knownCountry = props.reconnectCountry && bankCountries.includes(props.reconnectCountry);

        country.value = knownCountry ? props.reconnectCountry! : browserBankCountry();
        psuType.value = "personal";
        submitError.value = "";
        connecting.value = false;
        void loadBanks(props.reconnectBank ?? "");
    });
</script>

<style scoped>
    .sheet-lead {
        margin: 0 0 24px;
        color: var(--app-text-muted);
        font-size: var(--app-text-base);
        line-height: 1.5;
    }

    .steps {
        display: grid;
        gap: 10px;
        margin: 0 0 28px;
        padding: 0;
        counter-reset: step;
        list-style: none;
    }

    .steps li {
        display: flex;
        align-items: center;
        gap: 12px;
        color: var(--app-text);
        font-size: var(--app-text-base);
        font-weight: 500;
        line-height: 1.35;
        counter-increment: step;
    }

    .steps li::before {
        display: grid;
        flex: 0 0 auto;
        place-items: center;
        width: 26px;
        height: 26px;
        border-radius: 999px;
        background: var(--app-sunken);
        color: var(--color-primary);
        content: counter(step);
        font-size: var(--app-text-sm);
        font-weight: 650;
        font-variant-numeric: tabular-nums;
    }

    .access-note {
        margin: 24px 0 0;
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
        line-height: 1.5;
    }

    .submit-button {
        margin-top: 28px;
    }

    .access-note + .submit-button {
        margin-top: 16px;
    }
</style>
