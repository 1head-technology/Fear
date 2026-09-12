<template>
    <header class="app-header">
        <p class="app-greeting">
            <span class="greeting-prefix">Hey, </span>{{ firstName }}
        </p>
        <RouterLink
            class="profile-link"
            :to="{ name: 'account' }"
            :aria-label="`Open ${firstName}'s profile`"
        >
            <span aria-hidden="true">{{ initials }}</span>
        </RouterLink>
    </header>
</template>

<script setup lang="ts">
    import { computed } from "vue";
    import { RouterLink } from "vue-router";
    import { useAuthStore } from "../../stores/auth";
    import { userFirstName, userInitials } from "../../utils/user";

    const auth = useAuthStore();

    const firstName = computed(() => userFirstName(auth.user));
    const initials = computed(() => userInitials(auth.user));
</script>

<style scoped lang="scss">
    @use "../../theme/layout" as *;

    .app-header {
        position: sticky;
        top: 0;
        z-index: 10;
        isolation: isolate;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        min-height: calc(var(--app-header-height) + env(safe-area-inset-top));
        padding: calc(10px + env(safe-area-inset-top)) max(var(--app-gutter), env(safe-area-inset-right)) 10px max(var(--app-gutter), env(safe-area-inset-left));
        background: transparent;
    }

    .app-header::before {
        position: absolute;
        z-index: -1;
        inset: 0;
        background: transparent;
        content: "";
        pointer-events: none;
    }

    @supports ((-webkit-backdrop-filter: blur(1px)) or (backdrop-filter: blur(1px))) {
        .app-header::before {
            -webkit-backdrop-filter: blur(3px);
            backdrop-filter: blur(3px);
            -webkit-mask-image: linear-gradient(to bottom, black 0%, rgb(0 0 0 / 0.72) 45%, transparent 100%);
            mask-image: linear-gradient(to bottom, black 0%, rgb(0 0 0 / 0.72) 45%, transparent 100%);
        }
    }

    .app-greeting {
        min-width: 0;
        margin: 0;
        overflow: hidden;
        color: var(--app-text);
        font-size: 1.125rem;
        font-weight: 650;
        line-height: 1.3;
        letter-spacing: -0.025em;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .greeting-prefix {
        color: var(--app-text-muted);
        font-weight: 500;
    }

    .profile-link {
        display: grid;
        flex: 0 0 auto;
        width: 40px;
        height: 40px;
        place-items: center;
        border: 2px solid var(--app-surface);
        border-radius: 50%;
        background: var(--color-primary);
        color: var(--color-on-primary);
        box-shadow: var(--app-avatar-shadow);
        font-size: 0.875rem;
        font-weight: 650;
        letter-spacing: -0.02em;
        text-decoration: none;
        transition: transform 200ms var(--app-ease), box-shadow 200ms var(--app-ease);
    }

    @media (hover: hover) and (pointer: fine) {
        .profile-link:hover {
            transform: translateY(-1px);
            box-shadow: var(--app-avatar-shadow-hover);
        }
    }

    .profile-link:focus-visible {
        outline: 2px solid var(--color-primary);
        outline-offset: 3px;
        box-shadow: var(--app-avatar-shadow);
    }

    .profile-link:active {
        transform: scale(0.96);
    }

    @include reduced-motion {
        .profile-link {
            transition: none;
        }
    }
</style>
