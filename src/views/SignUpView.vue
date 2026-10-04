<template>
    <div class="signup-view">
        <header class="signup-header">
            <span class="wordmark">Fear</span>
        </header>

        <main class="signup-content">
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
                aria-labelledby="signup-title"
            >
                <h1 id="signup-title">
                    Create your account
                </h1>
                <p class="intro">
                    Start with one place to track your accounts and balances.
                </p>

                <BaseForm
                    :busy="auth.isSubmitting"
                    :submit-error="submitError"
                    :validate="validateSignUp"
                    @submit="submit"
                >
                    <template #default="{ errors, clearError }">
                        <BaseInput
                            id="name"
                            v-model="form.name"
                            label="Full name"
                            name="name"
                            autocomplete="name"
                            required
                            placeholder="Your name"
                            :error="errors.name"
                            @input="clearError('name')"
                        />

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
                            autocomplete="new-password"
                            required
                            minlength="8"
                            placeholder="Create a password"
                            hint="Use at least 8 characters."
                            :error="errors.password"
                            @input="clearError('password')"
                        />

                        <BaseSelectInput
                            id="currency"
                            v-model="form.defaultCurrency"
                            label="Default currency"
                            name="defaultCurrency"
                            hint="Your accounts in this currency appear first."
                        >
                            <option
                                v-for="currency in currencies"
                                :key="currency.code"
                                :value="currency.code"
                            >
                                {{ currency.code }} — {{ currency.name }}
                            </option>
                        </BaseSelectInput>
                    </template>

                    <template #actions>
                        <BaseButton
                            class="submit-button"
                            type="submit"
                            :disabled="auth.isSubmitting"
                        >
                            {{ auth.isSubmitting ? "Creating your account…" : "Create account" }}
                        </BaseButton>
                        <span
                            class="sr-only"
                            role="status"
                        >{{ auth.isSubmitting ? "Creating your account." : "" }}</span>
                    </template>
                </BaseForm>

                <p class="account-link">
                    Already have an account?
                    <RouterLink :to="{ name: 'sign-in' }">
                        Sign in
                    </RouterLink>
                </p>
            </section>

            <p class="legal-consent">
                By creating an account, you agree to the
                <RouterLink :to="{ name: 'terms' }">terms of use</RouterLink>
                and
                <RouterLink :to="{ name: 'privacy' }">privacy policy</RouterLink>.
            </p>

            <p class="signup-footer">
                Your money, at your pace.
            </p>
        </main>
    </div>
</template>

<script setup lang="ts">
    import { reactive, ref } from "vue";
    import { RouterLink, useRouter } from "vue-router";
    import BaseButton from "../components/base/BaseButton.vue";
    import BaseForm from "../components/base/BaseForm.vue";
    import BaseInput from "../components/base/BaseInput.vue";
    import BasePasswordInput from "../components/base/BasePasswordInput.vue";
    import BaseSelectInput from "../components/base/BaseSelectInput.vue";
    import { ApiError } from "../api/error";
    import { useAuthStore } from "../stores/auth";
    import { getBrowserCurrency, getBrowserCurrencyOptions } from "../utils/currency";

    const auth = useAuthStore();
    const router = useRouter();

    const defaultCurrency = getBrowserCurrency();
    const currencies = getBrowserCurrencyOptions(defaultCurrency);

    const form = reactive({
        name: "",
        email: "",
        password: "",
        defaultCurrency
    });
    const submitError = ref("");

    function validateSignUp(formElement: HTMLFormElement): Record<string, string> {
        const emailInput = formElement.elements.namedItem("email") as HTMLInputElement;

        return {
            name: form.name.trim() ? "" : "Enter your name.",
            email: form.email.trim() && emailInput.validity.valid ? "" : "Enter a valid email address.",
            password: form.password.trim() && form.password.length >= 8
                ? ""
                : "Use at least 8 characters.",
        };
    }

    async function submit(): Promise<void> {
        submitError.value = "";
        try {
            await auth.signup({
                ...form,
                name: form.name.trim(),
                email: form.email.trim(),
            });

            form.password = "";
            await router.replace({ name: "home" });
        }
        catch (error) {
            if (error instanceof ApiError && error.status === 0) {
                submitError.value = "We couldn't connect. Check your connection and try again.";
            }
            else if (error instanceof ApiError && (error.status === 400 || error.status === 409)) {
                submitError.value = "Check your details and try again. If this email is already registered, sign in instead.";
            }
            else {
                submitError.value = "We couldn't create your account. Please try again.";
            }
        }
    }
</script>

<style scoped lang="scss">
    @use "../theme/layout" as *;

    .signup-view {
        min-height: 100dvh;
        padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
    }

    .signup-header {
        padding: 28px 32px;
    }

    .wordmark {
        font-size: 32px;
        font-weight: 700;
        letter-spacing: -0.035em;
        line-height: 1;
    }

    .signup-content {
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

    .signup-footer {
        margin: 24px 0 0;
        color: var(--color-foreground-muted);
        font-size: 14px;
        text-align: center;
    }

    .account-link {
        margin: 24px 0 0;
        color: var(--color-foreground-muted);
        font-size: 14px;
        text-align: center;
    }

    .legal-consent {
        max-width: 36ch;
        margin: 24px auto 0;
        color: var(--color-foreground-muted);
        font-size: 13px;
        line-height: 1.5;
        text-align: center;
    }

    .legal-consent a,
    .account-link a {
        color: var(--color-primary);
        font-weight: 600;
        text-decoration-thickness: 1px;
        text-underline-offset: 3px;
    }

    @include form-compact {
        .signup-header {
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
        .signup-content {
            margin-top: var(--app-space-6);
        }
    }

</style>
