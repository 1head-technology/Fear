import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "../stores/auth";

export const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    scrollBehavior(to, from, savedPosition) {
        if (to.fullPath === from.fullPath) {
            return false;
        }

        return savedPosition ?? { left: 0, top: 0 };
    },
    routes: [
        {
            path: "/",
            component: () => import("../components/layout/AppShell.vue"),
            meta: { requiresAuth: true },
            children: [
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
                    meta: { title: "Transactions" },
                },
                {
                    path: "budgets",
                    name: "budgets",
                    component: () => import("../views/BudgetsView.vue"),
                    meta: { title: "Budgets" },
                },
                {
                    path: "goals",
                    name: "goals",
                    component: () => import("../views/GoalsView.vue"),
                    meta: { title: "Goals" },
                },
                {
                    path: "account",
                    name: "account",
                    component: () => import("../views/ProfileView.vue"),
                    meta: { title: "Profile" },
                },
                {
                    path: "accounts",
                    name: "accounts",
                    component: () => import("../views/AccountsView.vue"),
                    meta: { title: "Accounts" },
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
