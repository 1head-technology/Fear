<template>
    <Teleport to="body">
        <Transition name="sheet">
            <div
                v-if="open"
                ref="scrim"
                class="sheet-scrim"
                :style="{ zIndex }"
                @click.self="emit('close')"
            >
                <div
                    ref="panel"
                    class="sheet-panel"
                    role="dialog"
                    aria-modal="true"
                    :aria-labelledby="titleId"
                    tabindex="-1"
                    @keydown="trapFocus"
                >
                    <span
                        class="sheet-handle"
                        aria-hidden="true"
                    />

                    <header class="sheet-header">
                        <h2
                            :id="titleId"
                            class="sheet-title"
                        >
                            {{ title }}
                        </h2>
                        <button
                            type="button"
                            class="sheet-close"
                            :aria-label="`Close ${title}`"
                            @click="emit('close')"
                        >
                            <X
                                :size="20"
                                :stroke-width="2.2"
                                aria-hidden="true"
                            />
                        </button>
                    </header>

                    <div class="sheet-body">
                        <slot />
                    </div>
                </div>
            </div>
        </Transition>
    </Teleport>
</template>

<script setup lang="ts">
    import { nextTick, onBeforeUnmount, useTemplateRef, watch } from "vue";
    import { X } from "@lucide/vue";
    import { useOverlayLayer } from "../../composables/useOverlayStack";

    const props = defineProps<{
        open: boolean;
        title: string;
        titleId: string;
        initialFocus?: string;
    }>();

    const emit = defineEmits<{
        close: [];
    }>();

    const scrim = useTemplateRef<HTMLElement>("scrim");
    const panel = useTemplateRef<HTMLElement>("panel");
    const { zIndex, acquire, release } = useOverlayLayer();

    const FOCUSABLE_SELECTOR = [
        "a[href]",
        "button:not([disabled])",
        "input:not([disabled])",
        "select:not([disabled])",
        "textarea:not([disabled])",
        "[tabindex]:not([tabindex='-1'])",
    ].join(",");

    let previouslyFocused: HTMLElement | null = null;

    function focusableElements(): HTMLElement[] {
        if (!panel.value) {
            return [];
        }

        return Array.from(panel.value.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
            .filter((element) => element.getClientRects().length > 0);
    }

    function trapFocus(event: KeyboardEvent): void {
        if (event.key !== "Tab" || !panel.value) {
            return;
        }

        const elements = focusableElements();
        const first = elements[0];
        const last = elements[elements.length - 1];

        if (!first || !last) {
            event.preventDefault();
            panel.value.focus();
            return;
        }

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        }
        else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }

    async function activate(): Promise<void> {
        // Captured before acquiring: inerting the branch that holds focus blurs it.
        previouslyFocused = document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;

        await nextTick();

        if (!scrim.value) {
            return;
        }

        acquire(scrim.value, () => emit("close"));

        const initialFocus = props.initialFocus
            ? panel.value?.querySelector<HTMLElement>(props.initialFocus)
            : null;

        initialFocus?.focus({ preventScroll: true });

        if (!initialFocus) {
            panel.value?.focus({ preventScroll: true });
        }
    }

    function deactivate(): void {
        // Released first: focus cannot enter a branch that is still inert.
        release();
        previouslyFocused?.focus({ preventScroll: true });
        previouslyFocused = null;
    }

    watch(() => props.open, (open) => {
        if (open) {
            void activate();
        }
        else {
            deactivate();
        }
    });

    onBeforeUnmount(() => {
        if (props.open) {
            deactivate();
        }
    });
</script>

<style scoped lang="scss">
    @use "../../theme/layout" as *;

    .sheet-scrim {
        position: fixed;
        inset: 0;
        display: flex;
        align-items: flex-end;
        justify-content: center;
        overflow: hidden;
        background: var(--app-overlay);
    }

    .sheet-panel {
        display: flex;
        flex-direction: column;
        gap: 4px;

        width: min(100%, var(--app-shell-width));
        max-height: 92dvh;
        overflow: hidden;

        padding: 10px max(var(--app-gutter), env(safe-area-inset-right)) 0 max(var(--app-gutter), env(safe-area-inset-left));
        border-radius: var(--app-radius-2xl) var(--app-radius-2xl) 0 0;

        background: var(--app-card);
        color: var(--app-text);
        box-shadow: var(--app-shadow-lg);
    }

    .sheet-panel:focus {
        outline: none;
    }

    .sheet-handle {
        width: 40px;
        height: 4px;
        margin: 0 auto 6px;
        border-radius: 999px;
        background: var(--app-skeleton);
    }

    .sheet-header {
        display: flex;
        flex: 0 0 auto;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 20px;
    }

    .sheet-title {
        margin: 0;
        font-size: var(--app-text-lg);
        font-weight: 650;
        letter-spacing: var(--app-tracking-tight);
    }

    .sheet-close {
        display: grid;
        flex: 0 0 auto;
        place-items: center;
        width: 44px;
        height: 44px;
        border: 0;
        border-radius: 999px;
        background: var(--app-sunken);
        color: var(--app-text-muted);
        transition: color 120ms var(--app-ease), background 120ms var(--app-ease);
    }

    .sheet-body {
        min-height: 0;
        padding-bottom: calc(var(--app-space-6) + env(safe-area-inset-bottom));
        overflow-x: hidden;
        overflow-y: auto;
        overscroll-behavior: contain;
    }

    .sheet-close:hover {
        background: var(--app-skeleton);
        color: var(--app-text);
    }

    .sheet-enter-active,
    .sheet-leave-active {
        transition: opacity 160ms var(--app-ease);
    }

    .sheet-leave-active {
        pointer-events: none;
    }

    .sheet-enter-active .sheet-panel,
    .sheet-leave-active .sheet-panel {
        transition: transform 180ms var(--app-ease);
    }

    .sheet-enter-from,
    .sheet-leave-to {
        opacity: 0;
    }

    .sheet-enter-from .sheet-panel,
    .sheet-leave-to .sheet-panel {
        transform: translateY(20px);
    }

    @include reduced-motion {
        .sheet-close,
        .sheet-enter-active,
        .sheet-leave-active,
        .sheet-enter-active .sheet-panel,
        .sheet-leave-active .sheet-panel {
            transition: none;
        }

        .sheet-enter-from .sheet-panel,
        .sheet-leave-to .sheet-panel {
            transform: none;
        }
    }
</style>
