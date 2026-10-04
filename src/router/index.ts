import { createRouter, createWebHistory, type RouteLocationRaw } from "vue-router";
import { useAuthStore } from "../stores/auth";

declare module "vue-router" {
    interface RouteMeta {
        title?: string;
        requiresAuth?: boolean;
        guestOnly?: boolean;
        /** Where the sub-page back button goes when there is no in-app history. */
        backTo?: RouteLocationRaw;
    }
}

export const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        // Primary views: the ones reachable from the bottom navigation.
        {
            path: "/",
            component: () => import("../components/layout/AppShell.vue"),
            meta: { requiresAuth: true },
            children: [
                {
                    path: "banking/callback",
                    name: "banking-callback",
                    component: () => import("../views/BankingCallbackView.vue"),
                    meta: { requiresAuth: false, title: "Connect your bank" },
                },
                {
                    path: "",
                    redirect: { name: "home" },
                },
                {
                    path: "home",
                    name: "home",
                    component: () => import("../views/HomeView.vue"),
                    meta: { title: "Home" },
                },
                {
                    path: "transactions",
                    name: "transactions",
                    component: () => import("../views/TransactionsView.vue"),
                    meta: { title: "Activity" },
                },
                {
                    path: "accounts",
                    name: "accounts",
                    component: () => import("../views/AccountsView.vue"),
                    meta: { title: "Accounts" },
                },
            ],
        },
        // Secondary views: pushed on top of a primary view, with a back bar instead of the navigation.
        {
            path: "/",
            component: () => import("../components/layout/SubPageShell.vue"),
            meta: { requiresAuth: true },
            children: [
                {
                    path: "transactions/:transactionId",
                    name: "transaction-detail",
                    component: () => import("../views/TransactionDetailView.vue"),
                    meta: { title: "Transaction", backTo: { name: "transactions" } },
                },
                {
                    path: "account",
                    name: "account",
                    component: () => import("../views/ProfileView.vue"),
                    meta: { title: "Profile", backTo: { name: "home" } },
                },
            ],
        },
        {
            path: "/sign-up",
            name: "sign-up",
            component: () => import("../views/SignUpView.vue"),
            meta: { guestOnly: true, title: "Create your account" },
        },
        {
            path: "/sign-in",
            name: "sign-in",
            component: () => import("../views/SignInView.vue"),
            meta: { guestOnly: true, title: "Sign in" },
        },
        {
            path: "/privacy",
            name: "privacy",
            component: () => import("../views/PrivacyView.vue"),
            meta: { title: "Privacy policy" },
        },
        {
            path: "/terms",
            name: "terms",
            component: () => import("../views/TermsView.vue"),
            meta: { title: "Terms of use" },
        },
        {
            path: "/:pathMatch(.*)*",
            name: "not-found",
            component: () => import("../views/NotFoundView.vue"),
            meta: { title: "Page not found" },
        },
    ],
});

router.beforeEach(async (to) => {
    const auth = useAuthStore();

    await auth.restoreSession();

    if (to.meta.requiresAuth && !auth.isAuthenticated) {
        return {
            name: "sign-in",
            query: { redirect: to.fullPath },
        };
    }

    if (to.meta.guestOnly && auth.isAuthenticated) {
        return { name: "home" };
    }
});

router.afterEach((to) => {
    const title = typeof to.meta.title === "string" ? to.meta.title : "Fear";
    document.title = title === "Fear" ? title : `${title} · Fear`;
});
