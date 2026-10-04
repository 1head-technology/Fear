<template>
    <section
        class="callback"
        aria-labelledby="callback-title"
    >
        <h1 id="callback-title">
            {{ title }}
        </h1>
        <p role="status">
            {{ message }}
        </p>
        <RouterLink
            v-if="needsLogin"
            :to="{ name: 'sign-in', query: { redirect: '/banking/callback' } }"
        >
            Sign in to finish
        </RouterLink>
        <BaseButton
            v-else-if="wrongUser"
            type="button"
            @click="signOut"
        >
            Sign out and switch account
        </BaseButton>
        <div
            v-else-if="connected"
            class="callback-actions"
        >
            <BaseButton
                type="button"
                @click="router.push({ name: 'accounts' })"
            >
                See your accounts
            </BaseButton>
            <BaseButton
                type="button"
                variant="outline"
                @click="router.push({ name: 'transactions' })"
            >
                See transactions
            </BaseButton>
        </div>
        <RouterLink
            v-else-if="!processing"
            :to="{ name: 'accounts' }"
        >
            Go to accounts
        </RouterLink>
    </section>
</template>

<script setup lang="ts">
    import { computed, onMounted, ref } from "vue";
    import { RouterLink, useRouter } from "vue-router";
    import { bankingApi, type BankCallback } from "../api/banking";
    import { ApiError } from "../api/error";
    import { useAuthStore } from "../stores/auth";
    import { bankingCallbackKey, bankingOwnerKey, parseBankCallback } from "../utils/banking";
    import BaseButton from "../components/base/BaseButton.vue";

    const auth = useAuthStore();
    const router = useRouter();
    const processing = ref(true);
    const wrongUser = ref(false);
    const connected = ref(false);
    const needsLogin = computed(() => !auth.isAuthenticated && !processing.value);
    const title = ref("Finishing your bank connection");
    const message = ref("Importing your accounts and transactions. This can take a few minutes…");

    async function signOut(): Promise<void> {
        auth.clearSession();
        await router.replace({ name: "sign-in", query: { redirect: "/banking/callback" } });
    }

    async function complete(): Promise<void> {
        let payload: BankCallback | null = null;
        try {
            const query = new URLSearchParams(window.location.search);
            if (query.size) {
                payload = parseBankCallback(query);
                sessionStorage.removeItem(bankingCallbackKey);
                if (payload) {
                    sessionStorage.setItem(bankingCallbackKey, JSON.stringify({ payload, expiresAt: Date.now() + 30 * 60_000 }));
                }
                await router.replace({ name: "banking-callback" });
            }
            else {
                const saved = sessionStorage.getItem(bankingCallbackKey);
                if (saved) {
                    const pending = JSON.parse(saved);
                    if (pending.expiresAt > Date.now()) {
                        payload = parseBankCallback(new URLSearchParams(pending.payload));
                    }
                }
            }
            if (!payload) {
                sessionStorage.removeItem(bankingCallbackKey);
                title.value = "This link can’t be used";
                message.value = "It’s incomplete, expired or already used. Check your bank connections in Accounts, or start a new one there.";
                return;
            }
            if (!auth.isAuthenticated) {
                title.value = "Sign in to finish connecting";
                message.value = "Your bank’s response is saved in this tab for 30 minutes. Sign in here with the account you used to start the connection.";
                return;
            }
            const owner = sessionStorage.getItem(bankingOwnerKey);
            if (owner && owner !== auth.user?.id) {
                wrongUser.value = true;
                title.value = "Switch accounts to finish";
                message.value = "This connection was started from a different account. Sign out, then sign in with that account to finish connecting.";
                return;
            }

            sessionStorage.removeItem(bankingCallbackKey);
            try {
                const connection = await bankingApi.complete(payload);
                if (payload.error) {
                    title.value = "Connection not completed";
                    message.value = "Your bank didn’t grant access, so nothing was imported. You can try again from Accounts.";
                }
                else if (connection.lastError) {
                    title.value = "Bank connected, but the import didn’t finish";
                    message.value = "In Accounts, choose Sync now on this connection to import your accounts and transactions.";
                }
                else if (!connection.accounts.length) {
                    title.value = "Bank connected, but no accounts were shared";
                    message.value = "Reconnect from Accounts and select at least one account when your bank asks.";
                }
                else {
                    const count = connection.accounts.length;
                    const accounts = count === 1 ? "1 account" : `${count} accounts`;

                    connected.value = true;
                    title.value = `${connection.bankName} is connected`;
                    message.value = `We imported ${accounts} with their completed transactions. They’ll keep updating every few hours.`;
                }
            }
            catch (cause) {
                if (cause instanceof ApiError && cause.status === 401) {
                    sessionStorage.setItem(bankingCallbackKey, JSON.stringify({ payload, expiresAt: Date.now() + 30 * 60_000 }));
                    title.value = "Sign in to finish connecting";
                    message.value = "Your session expired before the connection finished. Your bank’s response is saved in this tab for 30 minutes; sign in here to complete it.";
                    return;
                }
                title.value = "Couldn’t confirm the connection";
                message.value = "Check its status in Accounts. If it shows Connected, choose Sync now. Otherwise, start a new connection; this approval can’t be reused.";
            }
        }
        catch {
            title.value = "Couldn’t read your bank’s response";
            message.value = "Your browser is blocking site data this page needs. Allow site data for this site, then start a new connection from Accounts.";
            await router.replace({ name: "banking-callback" });
        }
        finally {
            processing.value = false;
        }
    }

    onMounted(complete);
</script>

<style scoped>
    .callback {
        line-height: 1.5;
    }

    h1 {
        font-size: var(--app-text-lg);
    }

    p {
        color: var(--app-text-muted);
    }

    .callback-actions {
        display: grid;
        gap: 12px;
        margin-top: 28px;
    }

    a {
        display: inline-block;
        padding: 12px 0;
        color: var(--color-primary);
        font-weight: 600;
    }
</style>
