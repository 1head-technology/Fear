<template>
    <div class="signin-view">
        <header class="signin-header">
            <span class="wordmark">Fear</span>
        </header>

        <main class="signin-content">
            <section
                v-if="auth.isRestoring"
                aria-busy="true"
            >
                <h1>Checking your session…</h1>
                <p
                    class="intro"
                    role="status"
                >
                    This should only take a moment.
                </p>
            </section>

            <section v-else-if="auth.restorationError">
                <h1>We couldn't open your account</h1>
                <p
                    class="intro"
                    role="alert"
                >
                    {{ auth.restorationError }}
                </p>
                <BaseButton
                    class="submit-button"
                    type="button"
                    @click="auth.restoreSession()"
                >
                    Retry
                </BaseButton>
            </section>

            <section
                v-else-if="!auth.isAuthenticated"
                aria-labelledby="signin-title"
            >
                <h1 id="signin-title">
                    Welcome back
                </h1>
                <p class="intro">
                    Use your password or passkey to continue to your accounts.
                </p>

                <BaseForm
                    ref="passwordForm"
                    :busy="auth.isSubmitting"
                    :submit-error="submitError"
                    :validate="validatePassword"
                    @submit="submitPassword"
                >
                    <template #default="{ errors, clearError }">
                        <BaseInput
                            id="email"
                            v-model="form.email"
                            label="Email address"
                            name="email"
                            type="email"
                            autocomplete="email"
                            autocapitalize="none"
                            :spellcheck="false"
                            required
                            placeholder="you@example.com"
                            :error="errors.email"
                            @input="clearError('email')"
                        />

                        <BasePasswordInput
                            id="password"
                            v-model="form.password"
                            label="Password"
                            name="password"
                            autocomplete="current-password"
                            required
                            placeholder="Your password"
                            :error="errors.password"
                            @input="clearError('password')"
                        />
                    </template>

                    <template #actions>
                        <BaseButton
                            class="submit-button"
                            type="submit"
                            :disabled="auth.isSubmitting"
                        >
                            {{ passwordButtonLabel }}
                        </BaseButton>
                    </template>
                </BaseForm>

                <div
                    class="divider"
                    aria-hidden="true"
                >
                    <span>or</span>
                </div>

                <BaseButton
                    class="passkey-button"
                    type="button"
                    :disabled="auth.isSubmitting || !passkeySupported"
                    :aria-describedby="passkeySupported ? undefined : 'passkey-support-message'"
                    @click="submitPasskey"
                >
                    <KeyRound
                        :size="20"
                        :stroke-width="2.2"
                        aria-hidden="true"
                    />
                    {{ passkeyButtonLabel }}
                </BaseButton>
                <p
                    v-if="!passkeySupported"
                    id="passkey-support-message"
                    class="passkey-support"
                >
                    Passkeys aren't available in this browser. You can still sign in with your password.
                </p>

                <p class="account-link">
                    New here?
                    <RouterLink :to="{ name: 'sign-up' }">
                        Create an account
                    </RouterLink>
                </p>
            </section>

            <p class="signin-footer">
                Your money, at your pace.
            </p>
        </main>
    </div>
</template>

<script setup lang="ts">
    import { computed, reactive, ref, useTemplateRef } from "vue";
    import { RouterLink, useRouter } from "vue-router";
    import { KeyRound } from "@lucide/vue";
    import { ApiError } from "../api/error";
    import { isPasskeySupported } from "../auth";
    import BaseButton from "../components/base/BaseButton.vue";
    import BaseForm from "../components/base/BaseForm.vue";
    import BaseInput from "../components/base/BaseInput.vue";
    import BasePasswordInput from "../components/base/BasePasswordInput.vue";
    import { useAuthStore } from "../stores/auth";

    const auth = useAuthStore();
    const router = useRouter();
    const passkeySupported = isPasskeySupported();

    // refs
    const passwordForm = useTemplateRef<InstanceType<typeof BaseForm>>("passwordForm");
    const form = reactive({
        email: "",
        password: ""
    });
    const submitError = ref("");
    const activeMethod = ref<"password" | "passkey" | null>(null);

    // computed
    const passwordButtonLabel = computed(() => {
        return activeMethod.value === "password" ? "Signing in…" : "Sign in";
    });
    const passkeyButtonLabel = computed(() => {
        return activeMethod.value === "passkey" ? "Waiting for your passkey…" : "Sign in with a passkey";
    });

    // functions
    function setPasswordError(error: unknown): void {
        if (error instanceof ApiError && error.status === 0) {
            submitError.value = "We couldn't connect. Check your connection and try again.";
        }
        else if (error instanceof ApiError && (error.status === 400 || error.status === 401)) {
            submitError.value = "Email or password is incorrect. Check both and try again.";
        }
        else {
            submitError.value = "We couldn't sign you in. Check your details and try again.";
        }
    }

    function setPasskeyError(error: unknown): void {
        if (error instanceof DOMException && error.name === "NotAllowedError") {
            submitError.value = "Passkey sign-in was cancelled or timed out. Try again, or sign in with your password.";
        }
        else if (error instanceof DOMException && error.name === "NotSupportedError") {
            submitError.value = error.message;
        }
        else if (error instanceof ApiError && error.status === 0) {
            submitError.value = "We couldn't connect. Check your connection and try again.";
        }
        else if (error instanceof ApiError && (error.status === 400 || error.status === 401)) {
            submitError.value = "That passkey couldn't be verified. Try again, or sign in with your password.";
        }
        else {
            submitError.value = "We couldn't sign you in with that passkey. Try again, or sign in with your password.";
        }
    }

    function validatePassword(formElement: HTMLFormElement): Record<string, string> {
        const emailInput = formElement.elements.namedItem("email") as HTMLInputElement;

        return {
            email: form.email.trim() && emailInput.validity.valid ? "" : "Enter a valid email address.",
            password: form.password ? "" : "Enter your password.",
        };
    }

    async function submitPassword(): Promise<void> {
        submitError.value = "";
        activeMethod.value = "password";

        try {
            await auth.login({
                email: form.email.trim(),
                password: form.password,
            });
            form.password = "";
            await router.replace({ name: "home" });
        }
        catch (error) {
            setPasswordError(error);
        }
        finally {
            activeMethod.value = null;
        }
    }

    async function submitPasskey(): Promise<void> {
        if (auth.isSubmitting || !passkeySupported) {
            return;
        }

        submitError.value = "";
        passwordForm.value?.clearErrors();
        activeMethod.value = "passkey";

        try {
            await auth.loginWithPasskey();
            form.password = "";
            await router.replace({ name: "home" });
        }
        catch (error) {
            setPasskeyError(error);
        }
        finally {
            activeMethod.value = null;
        }
    }
</script>

<style scoped lang="scss">
    @use "../theme/layout" as *;

    .signin-view {
        min-height: 100dvh;
        padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
    }

    .signin-header {
        padding: 28px 32px;
    }

    .wordmark {
        font-size: 32px;
        font-weight: 700;
        letter-spacing: -0.035em;
        line-height: 1;
    }

    .signin-content {
        width: min(100% - 48px, 440px);
        margin: clamp(24px, 5vh, 48px) auto 32px;
    }

    h1 {
        margin: 0;
        font-size: 32px;
        font-weight: 650;
        line-height: 1.15;
        letter-spacing: -0.04em;
        overflow-wrap: anywhere;
    }

    .intro {
        margin: 16px 0 28px;
        color: var(--color-foreground-muted);
        line-height: 1.5;
    }

    .submit-button {
        margin-top: 28px;
    }

    .divider {
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        gap: 12px;
        align-items: center;
        margin: 24px 0;
        color: var(--color-foreground-muted);
        font-size: 13px;
    }

    .divider::before,
    .divider::after {
        height: 1px;
        background: var(--color-border-subtle);
        content: "";
    }

    .passkey-button {
        display: flex;
        gap: 10px;
        align-items: center;
        justify-content: center;
        border: 1px solid var(--color-border-subtle);
        background: color-mix(in oklch, var(--color-surface) 78%, transparent);
        color: var(--color-foreground);
        box-shadow: none;
        backdrop-filter: blur(14px) saturate(110%);
    }

    .passkey-button:hover:not(:disabled) {
        background: var(--color-surface-raised);
    }

    .passkey-support {
        margin: 12px 8px 0;
        color: var(--color-foreground-muted);
        font-size: 12px;
        line-height: 1.5;
        text-align: center;
    }

    .account-link,
    .signin-footer {
        color: var(--color-foreground-muted);
        font-size: 14px;
        text-align: center;
    }

    .account-link {
        margin: 24px 0 0;
    }

    .account-link a {
        color: var(--color-primary);
        font-weight: 600;
        text-decoration-thickness: 1px;
        text-underline-offset: 3px;
    }

    .signin-footer {
        margin: 24px 0 0;
    }

    @include form-compact {
        .signin-header {
            padding: 24px;
        }

        .wordmark {
            font-size: 28px;
        }

        h1 {
            font-size: 30px;
        }
    }

    @media (max-height: 720px) {
        .signin-content {
            margin-top: var(--app-space-6);
        }
    }
</style>
