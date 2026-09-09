<template>
    <div
        ref="field"
        class="home-aurora"
        :class="{ 'is-paused': !visible || !inView }"
        aria-hidden="true"
    >
        <div class="aurora-light aurora-light-primary" />
        <div class="aurora-light aurora-light-secondary" />
        <div class="aurora-veil" />
    </div>
</template>

<script setup lang="ts">
    import { onMounted, onScopeDispose, ref } from "vue";

    const field = ref<HTMLElement>();
    const visible = ref(!document.hidden);
    const inView = ref(true);
    let observer: IntersectionObserver | undefined;

    function syncVisibility(): void {
        visible.value = !document.hidden;
    }

    onMounted(() => {
        document.addEventListener("visibilitychange", syncVisibility);

        if (field.value && "IntersectionObserver" in window) {
            observer = new IntersectionObserver(([entry]) => {
                inView.value = entry?.isIntersecting ?? false;
            });
            observer.observe(field.value);
        }
    });

    onScopeDispose(() => {
        document.removeEventListener("visibilitychange", syncVisibility);
        observer?.disconnect();
    });
</script>

<style scoped lang="scss">
    .home-aurora {
        --aurora-color: oklch(0.65 var(--seed-brand-c) var(--seed-brand-h));

        position: absolute;
        z-index: -1;
        inset: 0 0 auto;
        height: min(850px, 100%);
        overflow: hidden;
        pointer-events: none;
        contain: paint;
        background: linear-gradient(180deg, color-mix(in oklch, var(--color-brand-300) 16%, var(--app-surface)), var(--app-surface));
        mask-image: linear-gradient(to bottom, black 55%, transparent 100%);
    }

    .aurora-light {
        position: absolute;
        inset: -12% -35%;
        background: radial-gradient(ellipse at 30% 28%, var(--aurora-color), transparent 58%);
        mask-image:
            linear-gradient(90deg, transparent, black 18%, black 82%, transparent),
            linear-gradient(180deg, transparent, black 18%, black 82%, transparent);
        mask-composite: intersect;
        opacity: 0.52;
        animation: aurora-drift 12s ease-in-out -4s infinite alternate;
    }

    .aurora-light-primary {
        transform: translate(-22%, -8%) rotate(-18deg) scale(1.05);
    }

    .aurora-light-secondary {
        inset: -15% -40%;
        background: radial-gradient(ellipse at 78% 45%, var(--color-brand-400), transparent 50%);
        opacity: 0.46;
        transform: translate(20%, 8%) rotate(12deg);
        animation-name: aurora-return;
        animation-duration: 15s;
        animation-delay: -9s;
    }

    .aurora-veil {
        position: absolute;
        inset: 0;
        background:
            radial-gradient(ellipse 52% 24% at 50% 25%, color-mix(in oklch, var(--app-surface) 86%, transparent), transparent 100%),
            linear-gradient(180deg, transparent 28%, color-mix(in oklch, var(--app-surface) 80%, transparent) 56%, var(--app-surface) 90%);
    }

    .is-paused .aurora-light {
        animation-play-state: paused;
    }

    @keyframes aurora-drift {
        to {
            transform: translate(22%, 5%) rotate(12deg) scale(1.15);
        }
    }

    @keyframes aurora-return {
        to {
            transform: translate(-22%, -6%) rotate(-16deg) scale(1.12);
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .aurora-light {
            animation: none;
        }
    }

    @media (forced-colors: active) {
        .home-aurora {
            display: none;
        }
    }
</style>
