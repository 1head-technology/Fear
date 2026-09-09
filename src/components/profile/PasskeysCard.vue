<template>
    <section
        class="passkeys-card"
        aria-labelledby="passkeys-title"
    >
        <header class="passkeys-header">
            <span
                class="passkeys-icon"
                aria-hidden="true"
            >
                <KeyRound
                    :size="20"
                    :stroke-width="2.1"
                />
            </span>
            <div class="passkeys-heading">
                <h2 id="passkeys-title">
                    Passkeys
                </h2>
                <span class="passkeys-count">{{ countLabel }}</span>
            </div>
        </header>

        <p class="passkeys-intro">
            Sign in securely with your fingerprint, face, or device PIN.
        </p>

        <button
            class="add-passkey"
            type="button"
            :disabled="isLoading || !passkeySupported"
            :aria-describedby="passkeySupported ? undefined : 'passkey-support-message'"
            @click="openAddSheet"
        >
            <Plus
                :size="18"
                :stroke-width="2.3"
                aria-hidden="true"
            />
            Add a passkey
        </button>

        <p
            v-if="!passkeySupported"
            id="passkey-support-message"
            class="support-message"
        >
            Passkeys aren't available in this browser. Your saved passkeys can still be managed here.
        </p>

        <div
            v-if="isLoading"
            class="passkeys-loading"
            aria-busy="true"
        >
            <span
                class="sr-only"
                role="status"
            >Loading your passkeys.</span>
            <span
                v-for="placeholder in 2"
                :key="placeholder"
                class="passkey-skeleton"
                aria-hidden="true"
            >
                <span class="skeleton-tile" />
                <span class="skeleton-copy">
                    <span class="skeleton-line is-name" />
                    <span class="skeleton-line is-meta" />
                </span>
            </span>
        </div>

        <div
            v-else-if="loadError"
            class="passkeys-notice"
        >
            <p role="alert">
                {{ loadError }}
            </p>
            <button
                class="retry-button"
                type="button"
                @click="loadPasskeys"
            >
                Try again
            </button>
        </div>

        <p
            v-else-if="passkeys.length === 0"
            class="passkeys-empty"
        >
            No passkeys yet. Add one for faster, passwordless sign-in.
        </p>

        <ul
            v-else
            class="passkey-list"
        >
            <li
                v-for="passkey in passkeys"
                :key="passkey.id"
                class="passkey-row"
            >
                <span
                    class="passkey-device"
                    aria-hidden="true"
                >
                    <Fingerprint
                        :size="19"
                        :stroke-width="2.1"
                    />
                </span>
                <span class="passkey-details">
                    <span class="passkey-name">{{ passkey.name }}</span>
                    <span class="passkey-meta">{{ passkeyActivity(passkey) }}</span>
                </span>
                <button
                    class="remove-button"
                    type="button"
                    :aria-label="`Remove ${passkey.name}`"
                    @click="openRemoveSheet(passkey)"
                >
                    <Trash2
                        :size="18"
                        :stroke-width="2.1"
                        aria-hidden="true"
                    />
                </button>
            </li>
        </ul>

        <BaseSheet
            :open="isAddSheetOpen"
            title="Add a passkey"
            title-id="add-passkey-title"
            initial-focus="#passkey-name"
            @close="closeAddSheet"
        >
            <p class="sheet-intro">
                Give this passkey a name you'll recognize, such as “Personal phone”.
            </p>
            <BaseForm
                :busy="isAdding"
                :submit-error="addError"
                :validate="validatePasskey"
                @submit="addPasskey"
            >
                <template #default="{ errors, clearError }">
                    <BaseInput
                        id="passkey-name"
                        v-model="passkeyName"
                        label="Passkey name"
                        name="passkeyName"
                        autocomplete="off"
                        maxlength="100"
                        required
                        placeholder="Personal phone"
                        :error="errors.passkeyName"
                        @input="clearError('passkeyName')"
                    />
                </template>
                <template #actions>
                    <BaseButton
                        class="sheet-action"
                        type="submit"
                        :disabled="isAdding"
                    >
                        {{ isAdding ? "Waiting for your device…" : "Create passkey" }}
                    </BaseButton>
                </template>
            </BaseForm>
        </BaseSheet>

        <BaseSheet
            :open="selectedPasskey !== null"
            title="Remove passkey?"
            title-id="remove-passkey-title"
            @close="closeRemoveSheet"
        >
            <p class="sheet-intro">
                “{{ selectedPasskey?.name }}” will no longer sign in to this account. This won't remove it from your device or password manager.
            </p>
            <p
                v-if="removeError"
                class="remove-error"
                role="alert"
            >
                {{ removeError }}
            </p>
            <div class="remove-actions">
                <button
                    class="cancel-button"
                    type="button"
                    :disabled="isRemoving"
                    @click="closeRemoveSheet"
                >
                    Keep passkey
                </button>
                <button
                    class="confirm-remove"
                    type="button"
                    :disabled="isRemoving"
                    @click="removePasskey"
                >
                    {{ isRemoving ? "Removing…" : "Remove passkey" }}
                </button>
            </div>
        </BaseSheet>
    </section>
</template>

<script setup lang="ts">
    import { computed, onBeforeUnmount, onMounted, ref } from "vue";
    import { Fingerprint, KeyRound, Plus, Trash2 } from "@lucide/vue";
    import { ApiError } from "../../api/error";
    import { passkeyApi, type PasskeySummary } from "../../api/passkeys";
    import { isPasskeySupported, registerPasskey } from "../../auth";
    import { useAuthStore } from "../../stores/auth";
    import BaseButton from "../base/BaseButton.vue";
    import BaseForm from "../base/BaseForm.vue";
    import BaseInput from "../base/BaseInput.vue";
    import BaseSheet from "../base/BaseSheet.vue";

    const auth = useAuthStore();
    const passkeys = ref<PasskeySummary[]>([]);
    const isLoading = ref(true);
    const loadError = ref("");
    const isAddSheetOpen = ref(false);
    const passkeyName = ref("");
    const isAdding = ref(false);
    const addError = ref("");
    const selectedPasskey = ref<PasskeySummary | null>(null);
    const isRemoving = ref(false);
    const removeError = ref("");
    const passkeySupported = isPasskeySupported();
    const dateFormatter = new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
    });
    let loadController: AbortController | null = null;
    let mutationController: AbortController | null = null;

    const countLabel = computed(() => {
        if (isLoading.value || loadError.value) {
            return "";
        }

        return `${passkeys.value.length} saved`;
    });

    function token(): string {
        if (!auth.token) {
            throw new TypeError("Sign in before managing passkeys.");
        }

        return auth.token;
    }

    function describeError(error: unknown, fallback: string): string {
        if (error instanceof DOMException && error.name === "NotAllowedError") {
            return "Passkey setup was cancelled or timed out. Start again when you're ready.";
        }

        if (error instanceof DOMException && error.name === "NotSupportedError") {
            return error.message;
        }

        if (error instanceof ApiError && error.status === 0) {
            return "We couldn't connect. Check your connection and try again.";
        }

        if (error instanceof ApiError && (error.status === 400 || error.status === 401)) {
            return "That passkey request expired or couldn't be verified. Please start again.";
        }

        return fallback;
    }

    function passkeyActivity(passkey: PasskeySummary): string {
        const date = passkey.lastUsedAt ?? passkey.createdAt;
        const label = passkey.lastUsedAt ? "Last used" : "Added";

        return `${label} ${dateFormatter.format(new Date(date))}`;
    }

    async function loadPasskeys(): Promise<void> {
        loadController?.abort();
        const controller = new AbortController();
        loadController = controller;
        isLoading.value = true;
        loadError.value = "";

        try {
            passkeys.value = await passkeyApi.list(token(), controller.signal);
        }
        catch (error) {
            if (!(error instanceof DOMException && error.name === "AbortError")) {
                loadError.value = describeError(error, "We couldn't load your passkeys. Please try again.");
            }
        }
        finally {
            if (!controller.signal.aborted) {
                isLoading.value = false;
            }

            if (loadController === controller) {
                loadController = null;
            }
        }
    }

    function openAddSheet(): void {
        passkeyName.value = "";
        addError.value = "";
        isAddSheetOpen.value = true;
    }

    function closeAddSheet(): void {
        if (!isAdding.value) {
            isAddSheetOpen.value = false;
        }
    }

    function validatePasskey(): Record<string, string> {
        const name = passkeyName.value.trim();

        return {
            passkeyName: name.length > 0 && name.length <= 100
                ? ""
                : "Enter a name between 1 and 100 characters.",
        };
    }

    async function addPasskey(): Promise<void> {
        mutationController = new AbortController();
        isAdding.value = true;
        addError.value = "";

        try {
            const passkey = await registerPasskey(token(), passkeyName.value, mutationController.signal);
            passkeys.value.push(passkey);
            isAddSheetOpen.value = false;
        }
        catch (error) {
            if (!(error instanceof DOMException && error.name === "AbortError")) {
                addError.value = describeError(error, "We couldn't create this passkey. Please try again.");
            }
        }
        finally {
            isAdding.value = false;
            mutationController = null;
        }
    }

    function openRemoveSheet(passkey: PasskeySummary): void {
        selectedPasskey.value = passkey;
        removeError.value = "";
    }

    function closeRemoveSheet(): void {
        if (!isRemoving.value) {
            selectedPasskey.value = null;
        }
    }

    async function removePasskey(): Promise<void> {
        if (!selectedPasskey.value) {
            return;
        }

        mutationController = new AbortController();
        isRemoving.value = true;
        removeError.value = "";

        try {
            await passkeyApi.delete(token(), selectedPasskey.value.id, mutationController.signal);
            passkeys.value = passkeys.value.filter((passkey) => passkey.id !== selectedPasskey.value?.id);
            selectedPasskey.value = null;
        }
        catch (error) {
            if (!(error instanceof DOMException && error.name === "AbortError")) {
                removeError.value = describeError(error, "We couldn't remove this passkey. Please try again.");
            }
        }
        finally {
            isRemoving.value = false;
            mutationController = null;
        }
    }

    onMounted(() => {
        void loadPasskeys();
    });

    onBeforeUnmount(() => {
        loadController?.abort();
        mutationController?.abort();
    });
</script>

<style scoped lang="scss">
    @use "../../theme/layout" as *;

    .passkeys-card {
        margin-top: var(--app-space-5);
        padding: var(--app-space-4);
        border-radius: var(--app-radius-xl);
        background: var(--app-card);
        box-shadow: var(--app-shadow-float);
    }

    .passkeys-header {
        display: flex;
        align-items: center;
        gap: var(--app-space-3);
    }

    .passkeys-icon,
    .passkey-device {
        display: grid;
        flex: 0 0 auto;
        place-items: center;
        width: 40px;
        height: 40px;
        border-radius: 13px;
        background: var(--app-sunken);
        color: var(--color-primary);
    }

    .passkeys-heading {
        display: flex;
        flex: 1;
        align-items: baseline;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: var(--app-space-1) var(--app-space-3);
        min-width: 0;
    }

    .passkeys-heading h2 {
        margin: 0;
        color: var(--app-text);
        font-size: var(--app-text-base);
        font-weight: 650;
        line-height: 1.3;
        letter-spacing: var(--app-tracking-snug);
    }

    .passkeys-count {
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
        font-weight: 550;
        white-space: nowrap;
    }

    .passkeys-count:empty {
        display: none;
    }

    .passkeys-intro,
    .support-message,
    .passkeys-empty,
    .sheet-intro,
    .passkeys-notice p,
    .remove-error {
        color: var(--app-text-muted);
        font-size: var(--app-text-sm);
        font-weight: 500;
        line-height: 1.5;
        overflow-wrap: anywhere;
    }

    .passkeys-intro {
        margin: var(--app-space-3) 0 var(--app-space-4);
        font-size: var(--app-text-base);
    }

    .add-passkey {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: var(--app-space-2);
        width: 100%;
        min-height: 54px;
        padding: var(--app-space-3) var(--app-space-4);
        border: 0;
        border-radius: var(--app-radius-lg);
        background: var(--app-sunken);
        color: var(--color-primary);
        font-size: var(--app-text-base);
        font-weight: 650;
        transition: background 120ms var(--app-ease), color 120ms var(--app-ease);
    }

    .add-passkey:hover:not(:disabled) {
        background: var(--app-skeleton);
        color: var(--color-primary-hover);
    }

    .add-passkey:disabled {
        cursor: not-allowed;
        opacity: 0.7;
    }

    .support-message {
        margin: var(--app-space-3) 0 0;
    }

    .passkeys-loading,
    .passkey-list,
    .passkeys-notice,
    .passkeys-empty {
        margin-top: var(--app-space-4);
        padding-top: var(--app-space-2);
        border-top: 1px solid var(--app-sunken);
    }

    .passkey-list {
        margin-bottom: 0;
        padding-left: 0;
        list-style: none;
    }

    .passkey-row,
    .passkey-skeleton {
        display: grid;
        grid-template-columns: 40px minmax(0, 1fr) 44px;
        align-items: center;
        gap: var(--app-space-3);
        min-height: 64px;
        padding-block: var(--app-space-2);
    }

    .passkey-row + .passkey-row,
    .passkey-skeleton + .passkey-skeleton {
        border-top: 1px solid var(--app-sunken);
    }

    .passkey-details,
    .skeleton-copy {
        display: flex;
        flex-direction: column;
        gap: var(--app-space-1);
        min-width: 0;
    }

    .passkey-name {
        color: var(--app-text);
        font-size: var(--app-text-base);
        font-weight: 600;
        line-height: 1.3;
        overflow-wrap: anywhere;
    }

    .passkey-meta {
        color: var(--app-text-muted);
        font-size: var(--app-text-xs);
        font-weight: 500;
        line-height: 1.5;
        overflow-wrap: anywhere;
    }

    .remove-button {
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        padding: 0;
        border: 0;
        border-radius: var(--app-radius-md);
        background: transparent;
        color: var(--app-text-muted);
        transition: background 120ms var(--app-ease), color 120ms var(--app-ease);
    }

    .remove-button:hover {
        background: var(--color-danger-background);
        color: var(--color-danger-foreground);
    }

    .passkeys-empty {
        margin-bottom: 0;
    }

    .passkeys-notice p {
        margin: var(--app-space-2) 0 var(--app-space-3);
        color: var(--color-danger-foreground);
    }

    .retry-button {
        min-height: 44px;
        padding: 0 var(--app-space-4);
        border: 0;
        border-radius: var(--app-radius-md);
        background: var(--app-sunken);
        color: var(--app-text);
        font-size: var(--app-text-sm);
        font-weight: 650;
    }

    .skeleton-tile,
    .skeleton-line {
        display: block;
        border-radius: var(--app-radius-md);
        background: var(--app-skeleton);
    }

    .skeleton-tile {
        width: 40px;
        height: 40px;
    }

    .skeleton-line {
        height: 10px;
    }

    .skeleton-line.is-name {
        width: min(140px, 80%);
    }

    .skeleton-line.is-meta {
        width: min(100px, 60%);
    }

    .passkey-skeleton::after {
        content: "";
        width: 32px;
        height: 32px;
        border-radius: var(--app-radius-md);
        background: var(--app-skeleton);
    }

    .sheet-intro {
        margin: 0 0 var(--app-space-6);
    }

    .sheet-action {
        margin-top: var(--app-space-7);
    }

    .remove-error {
        margin: var(--app-space-4) 0 0;
        padding: var(--app-space-4);
        border-radius: var(--app-radius-xl);
        background: var(--color-danger-background);
        color: var(--color-danger-foreground);
    }

    .remove-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--app-space-3);
        margin-top: var(--app-space-7);
    }

    .cancel-button,
    .confirm-remove {
        min-height: 54px;
        padding: var(--app-space-3);
        border: 0;
        border-radius: var(--app-radius-lg);
        font-size: var(--app-text-sm);
        font-weight: 650;
    }

    .cancel-button {
        background: var(--app-sunken);
        color: var(--app-text);
    }

    .confirm-remove {
        background: var(--color-danger-background);
        color: var(--color-danger-foreground);
    }

    .cancel-button:disabled,
    .confirm-remove:disabled {
        cursor: wait;
        opacity: 0.7;
    }

    .add-passkey:focus-visible,
    .remove-button:focus-visible,
    .retry-button:focus-visible,
    .cancel-button:focus-visible,
    .confirm-remove:focus-visible {
        outline: 2px solid var(--color-primary);
        outline-offset: 3px;
    }

    .add-passkey:active:not(:disabled),
    .retry-button:active,
    .cancel-button:active:not(:disabled) {
        background: var(--app-skeleton);
    }

    .remove-button:active {
        background: var(--color-danger-background);
        color: var(--color-danger-foreground);
    }

    @include compact {
        .remove-actions {
            grid-template-columns: 1fr;
        }
    }

    @include reduced-motion {
        .add-passkey,
        .remove-button {
            transition: none;
        }
    }
</style>
