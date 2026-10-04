<template>
    <LegalPage
        id="privacy"
        title="Privacy policy"
        summary="We collect only what we need to run the app, we don’t sell your data, and we don’t use it for advertising."
    >
        <section>
            <h2>Who we are</h2>
            <p>
                This app is operated by {{ legal.operator }}. If you have questions about your data, contact us at
                <a :href="`mailto:${legal.contactEmail}`">{{ legal.contactEmail }}</a>.
            </p>
        </section>

        <section>
            <h2>What we collect</h2>
            <ul>
                <li><strong>Account details:</strong> your name, email address and default currency.</li>
                <li><strong>Sign-in data:</strong> your password, stored only as a secure hash, and the public part of any passkeys you add.</li>
                <li><strong>Financial data you enter:</strong> accounts, balances, transactions, transfers, categories, budgets and savings goals.</li>
                <li><strong>Bank data, if you connect a bank:</strong> account names, currencies, balances and completed transactions, including recent history (currently up to 90 days) and new transactions after that.</li>
            </ul>
            <p>We never see or store your bank login details. You sign in and approve access directly with your bank.</p>
        </section>

        <section>
            <h2>How we use it</h2>
            <p>
                We use your data only to provide the app: to sign you in, show your balances and activity, and keep connected banks up to date. We don’t sell your data, share it with advertisers, or use it to profile you.
            </p>
        </section>

        <section>
            <h2>Who we share it with</h2>
            <ul>
                <li><strong>Enable Banking</strong>, our bank connection provider, when you connect a bank. It passes your approved bank data to us.</li>
                <li><strong>Google Fonts</strong>, which serves the app’s typeface. Your browser requests the font from Google, which receives your IP address.</li>
                <li><strong>Authorities</strong>, only when the law requires it.</li>
            </ul>
        </section>

        <section>
            <h2>What your browser stores</h2>
            <p>
                The app saves your sign-in session and theme preference in your browser’s local storage. While you connect a bank, it briefly keeps your bank’s response in this tab’s session storage. We don’t use analytics or advertising cookies.
            </p>
        </section>

        <section>
            <h2>How long we keep it</h2>
            <p>
                We keep your data for as long as you have an account. You can delete individual accounts and transactions in the app at any time. Disconnecting a bank stops new updates but keeps what was already imported. To delete your whole account and all its data, contact us.
            </p>
        </section>

        <section>
            <h2>Your rights</h2>
            <p>
                You can ask us for a copy of your data, or ask us to correct or delete it. If you live in the EEA or the UK, you also have rights under the GDPR, including the right to complain to your local data protection authority. To make a request, email
                <a :href="`mailto:${legal.contactEmail}`">{{ legal.contactEmail }}</a>.
            </p>
        </section>

        <section>
            <h2>Changes to this policy</h2>
            <p>
                If we change this policy, we’ll update the date at the top. If a change significantly affects how we use your data, we’ll tell you in the app before it takes effect.
            </p>
        </section>
    </LegalPage>
</template>

<script setup lang="ts">
    import LegalPage from "../components/layout/LegalPage.vue";
    import { legal } from "../utils/legal";
</script>
