import { computed, onScopeDispose, shallowRef } from "vue";

const BASE_OVERLAY_Z_INDEX = 40;
const OVERLAY_Z_INDEX_STEP = 10;

export interface OverlayLayer {
    id: symbol;
    root: HTMLElement;
    onDismiss: () => void;
    historyEntry: boolean;
}

interface Containing {
    contains(node: Node): boolean;
}

export function topLayer<T>(layers: readonly T[]): T | undefined {
    return layers[layers.length - 1];
}

/** Everything beside the branch holding the top overlay; never the branch itself. */
export function inertTargets<T extends Containing>(children: readonly T[], topRoot: Node): T[] {
    return children.filter((child) => !child.contains(topRoot));
}

export function overlayZIndex(depth: number): number {
    return BASE_OVERLAY_Z_INDEX + Math.max(depth, 0) * OVERLAY_Z_INDEX_STEP;
}

const layers = shallowRef<OverlayLayer[]>([]);
const inerted = new Set<HTMLElement>();
let lockedOverflow: string | null = null;
let listening = false;
let selfDrivenPops = 0;

function syncInert(): void {
    for (const node of inerted) {
        node.inert = false;
    }

    inerted.clear();

    const top = topLayer(layers.value);

    if (!top) {
        return;
    }

    const children = Array.from(document.body.children)
        .filter((child): child is HTMLElement => child instanceof HTMLElement);

    for (const node of inertTargets(children, top.root)) {
        node.inert = true;
        inerted.add(node);
    }
}

function syncScrollLock(): void {
    if (layers.value.length > 0) {
        if (lockedOverflow === null) {
            lockedOverflow = document.body.style.overflow;
            document.body.style.overflow = "hidden";
        }

        return;
    }

    if (lockedOverflow !== null) {
        document.body.style.overflow = lockedOverflow;
        lockedOverflow = null;
    }
}

function handleKeydown(event: KeyboardEvent): void {
    if (event.key !== "Escape") {
        return;
    }

    const top = topLayer(layers.value);

    if (!top) {
        return;
    }

    event.preventDefault();
    top.onDismiss();
}

function handlePopState(): void {
    if (selfDrivenPops > 0) {
        selfDrivenPops -= 1;
        return;
    }

    const top = topLayer(layers.value);

    if (!top) {
        return;
    }

    top.historyEntry = false;
    top.onDismiss();
}

/* Attached once and kept: a pop we triggered ourselves can arrive after the
   stack has already emptied, and it still has to be accounted for. */
function ensureListeners(): void {
    if (listening) {
        return;
    }

    listening = true;
    document.addEventListener("keydown", handleKeydown);
    window.addEventListener("popstate", handlePopState);
}

function sync(): void {
    syncScrollLock();
    syncInert();
}

export function useOverlayLayer() {
    const id = Symbol("overlay-layer");

    const depth = computed(() => layers.value.findIndex((layer) => layer.id === id));
    const isTop = computed(() => topLayer(layers.value)?.id === id);
    const zIndex = computed(() => overlayZIndex(depth.value));

    function acquire(root: HTMLElement, onDismiss: () => void): void {
        if (depth.value !== -1) {
            return;
        }

        ensureListeners();
        history.pushState({ ...history.state, overlay: true }, "");
        layers.value = [...layers.value, { id, root, onDismiss, historyEntry: true }];
        sync();
    }

    function release(): void {
        const index = depth.value;

        if (index === -1) {
            return;
        }

        const layer = layers.value[index];
        const wasTop = index === layers.value.length - 1;

        layers.value = layers.value.filter((entry) => entry.id !== id);
        sync();

        // Popping a lower layer would consume the topmost entry instead of its own.
        if (layer?.historyEntry && wasTop) {
            selfDrivenPops += 1;
            history.back();
        }
    }

    onScopeDispose(release);

    return { isTop, zIndex, acquire, release };
}

if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        document.removeEventListener("keydown", handleKeydown);
        window.removeEventListener("popstate", handlePopState);
        listening = false;
        layers.value = [];
        sync();
    });
}
