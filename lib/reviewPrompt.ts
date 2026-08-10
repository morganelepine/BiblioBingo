type Listener = (visible: boolean) => void;

let listeners: Listener[] = [];

/** Opens the "Tu aimes BiblioBingo ?" in-app review prompt. */
export function showReviewPrompt() {
    listeners.forEach((listener) => listener(true));
}

/** Subscribes to review prompt triggers.
 * Returns a function that unsubscribes the listener. */
export function subscribeReviewPrompt(listener: Listener): () => void {
    listeners.push(listener);
    return () => {
        listeners = listeners.filter((l) => l !== listener);
    };
}
