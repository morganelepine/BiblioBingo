import { Badge } from "../types";

export type CelebrationState = {
    bingoTitle: string;
    days: number;
    badges: Badge[];
} | null;

type Listener = (state: CelebrationState) => void;

let listeners: Listener[] = [];

/** Opens the bingo-completed celebration modal. */
export function showCelebration(state: NonNullable<CelebrationState>) {
    listeners.forEach((listener) => listener(state));
}

/** Subscribes to celebration triggers. Returns a function that unsubscribes the listener. */
export function subscribeCelebration(listener: Listener): () => void {
    listeners.push(listener);
    return () => {
        listeners = listeners.filter((l) => l !== listener);
    };
}
