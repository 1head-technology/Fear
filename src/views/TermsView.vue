<template>
    <LegalPage
        id="terms"
        title="Terms of use"
        summary="These terms explain what you can expect from the app and what we expect from you. By creating an account, you agree to them."
    >
        <section>
            <h2>The service</h2>
            <p>
                The app helps you track your finances across accounts in one place. It’s operated by {{ legal.operator }} and is currently free to use.
            </p>
        </section>

        <section>
            <h2>Your account</h2>
            <ul>
                <li>Give accurate details when you sign up, and keep your password and devices secure.</li>
                <li>You’re responsible for activity on your account. Tell us right away if you think someone else has accessed it.</li>
                <li>You must be old enough to agree to these terms where you live.</li>
            </ul>
        </section>

        <section>
            <h2>Bank connections</h2>
            <p>
                Bank connections are provided through Enable Banking. When you connect a bank, you approve read-only access at your bank: the app can see account details, balances and transactions, but it can’t make payments or move money. Access lasts for the period your bank allows, and you can disconnect at any time.
            </p>
            <p>
                Connections depend on your bank and our provider. They may be unavailable at times, and some bank entries may not be imported.
            </p>
        </section>

        <section>
            <h2>Not financial advice</h2>
            <p>
                The app shows information based on what you enter and what your bank shares. It doesn’t give financial, tax or investment advice. Always check important figures with your bank before you rely on them. Balances in different currencies are never converted or combined.
            </p>
        </section>

        <section>
            <h2>Acceptable use</h2>
            <p>
                Don’t misuse the app. That includes trying to access other people’s data, disrupting the service, or using it for anything illegal.
            </p>
        </section>

        <section>
            <h2>Availability and liability</h2>
            <p>
                We work to keep the app running and your data safe, but we provide it “as is”, without guarantees that it will always be available or error-free. To the extent the law allows, we’re not liable for indirect losses or for decisions you make based on information in the app. Nothing in these terms limits rights you have that can’t be waived by law.
            </p>
        </section>

        <section>
            <h2>Ending your use</h2>
            <p>
                You can stop using the app at any time. To delete your account and all its data, email
                <a :href="`mailto:${legal.contactEmail}`">{{ legal.contactEmail }}</a>.
                We may suspend accounts that break these terms.
            </p>
        </section>

        <section>
            <h2>Changes and governing law</h2>
            <p>
                If we change these terms, we’ll update the date at the top and tell you in the app about significant changes before they take effect. These terms are governed by the laws of {{ legal.governingLaw }}.
            </p>
            <p>
                Our
                <RouterLink :to="{ name: 'privacy' }">privacy policy</RouterLink>
                explains how we handle your data.
            </p>
        </section>
    </LegalPage>
</template>

<script setup lang="ts">
    import { RouterLink } from "vue-router";
    import LegalPage from "../components/layout/LegalPage.vue";
    import { legal } from "../utils/legal";
</script>
