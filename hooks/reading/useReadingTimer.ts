import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { READING_TIMER_QUERY_KEY } from "../../query/keys";
import type { ReadingSessionInput, UserBook } from "../../types";

const STORAGE_KEY = "reading_timer";

/** Kept on the device only: nothing reaches the API until the page is noted. */
export type ReadingTimer = {
    user_book_id: string;
    start_page: number;
    started_at: string;
    /** Time read before the last resume. */
    elapsed_ms: number;
    /** null while paused. */
    resumed_at: string | null;
};

/** From timestamps rather than a counter, so a closed app keeps counting. */
export function timerElapsedMs(timer: ReadingTimer, now = Date.now()) {
    const running = timer.resumed_at
        ? now - new Date(timer.resumed_at).getTime()
        : 0;
    return timer.elapsed_ms + Math.max(0, running);
}

/** The session to send with the page; null when under a second. */
export function timerSession(
    timer: ReadingTimer,
): ReadingSessionInput | null {
    const now = Date.now();
    const duration_seconds = Math.floor(timerElapsedMs(timer, now) / 1000);
    if (duration_seconds < 1) return null;
    return {
        started_at: timer.started_at,
        ended_at: new Date(now).toISOString(),
        duration_seconds,
        start_page: timer.start_page,
    };
}

async function loadTimer(): Promise<ReadingTimer | null> {
    const value = await AsyncStorage.getItem(STORAGE_KEY);
    return value ? (JSON.parse(value) as ReadingTimer) : null;
}

/**
 * The reading timer of the book in progress, shared through the query cache.
 * A timer left on another book (set aside, deleted) is ignored.
 */
export function useReadingTimer(
    reading: Pick<UserBook, "id" | "current_page"> | null | undefined,
) {
    const queryClient = useQueryClient();
    const { data: stored, isSuccess } = useQuery({
        queryKey: READING_TIMER_QUERY_KEY,
        queryFn: loadTimer,
        staleTime: Infinity,
    });
    const timer =
        stored && reading && stored.user_book_id === reading.id ? stored : null;

    function save(next: ReadingTimer | null) {
        queryClient.setQueryData(READING_TIMER_QUERY_KEY, next);
        void (next
            ? AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next))
            : AsyncStorage.removeItem(STORAGE_KEY));
    }

    return {
        timer,
        /** The stored timer is read: `timer` null now means none. */
        ready: isSuccess,
        start() {
            if (!reading) return;
            const now = new Date().toISOString();
            save({
                user_book_id: reading.id,
                start_page: reading.current_page ?? 0,
                started_at: now,
                elapsed_ms: 0,
                resumed_at: now,
            });
        },
        /** Returns the paused timer, to stop it with the page reached. */
        pause() {
            if (!timer?.resumed_at) return timer;
            const paused = {
                ...timer,
                elapsed_ms: timerElapsedMs(timer),
                resumed_at: null,
            };
            save(paused);
            return paused;
        },
        resume() {
            if (timer && !timer.resumed_at) {
                save({ ...timer, resumed_at: new Date().toISOString() });
            }
        },
        discard() {
            save(null);
        },
    };
}
