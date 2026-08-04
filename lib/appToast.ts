import { Badge } from "../types";

export type AppToastState = {
    icon?: string;
    message: string;
} | null;

type Listener = (state: AppToastState) => void;

const DISPLAY_MS = 3500;

let currentState: AppToastState = null; // The currently-displayed toast, or null if none is displayed.
let queue: { icon?: string; message: string }[] = []; // Toasts that have been requested but not yet displayed.
let listeners: Listener[] = []; // Functions that should be called when the toast state changes.
let hideTimer: ReturnType<typeof setTimeout> | null = null; // Timer for hiding the current toast after DISPLAY_MS milliseconds.

function notify() {
    listeners.forEach((listener) => listener(currentState));
}

/** Shows the next toast in the queue, or hides the current toast if the queue is empty. */
function showNext() {
    const next = queue.shift();
    currentState = next ?? null;
    notify();

    if (hideTimer) clearTimeout(hideTimer);
    if (currentState) {
        hideTimer = setTimeout(() => {
            hideTimer = null;
            showNext();
        }, DISPLAY_MS);
    }
}

/** Shows a transient toast. Queues if another one is already visible. */
export function showAppToast(message: string, icon?: string) {
    queue.push({ message, icon });
    if (!currentState) showNext();
}

/** Subscribes to toast state changes. Returns a function that unsubscribes the listener. */
export function subscribeAppToast(listener: Listener): () => void {
    listeners.push(listener);
    listener(currentState);
    return () => {
        listeners = listeners.filter((l) => l !== listener);
    };
}

/** Shows one toast per newly-earned badge, in order. */
export function showBadgeToasts(badges: readonly Badge[]) {
    badges.forEach((badge) => {
        showAppToast(`Badge "${badge.label}" débloqué !`, badge.icon);
    });
}
