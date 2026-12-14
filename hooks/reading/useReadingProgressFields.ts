import { useRef, useState } from "react";
import type { ReadingProgress } from "../../types";

// SMALLINT columns, as the API checks.
const MAX_PAGE = 32767;

const toPage = (text: string) => (text.trim() ? Number(text) : null);
const isPage = (page: number, min: number) =>
    Number.isInteger(page) && page >= min && page <= MAX_PAGE;

type Pages = { current_page: number; page_total: number | null };

/** Local editable state for the progress of the book in progress. */
export function useReadingProgressFields() {
    const [current, setCurrent] = useState("");
    const [total, setTotal] = useState("");
    const [startedAt, setStartedAt] = useState(new Date());
    const [showStartPicker, setShowStartPicker] = useState(false);
    // The values the fields opened with, to save only what was changed.
    const initial = useRef({ current: "", total: "", startedAt: "" });

    // Without a total of its own, the edition's length is offered.
    function reset(reading: ReadingProgress | null | undefined) {
        const values = {
            current: reading?.current_page?.toString() ?? "",
            total:
                (
                    reading?.page_total ?? reading?.book?.page_count
                )?.toString() ?? "",
            startedAt: reading?.started_at ?? new Date().toISOString(),
        };
        initial.current = values;
        setCurrent(values.current);
        setTotal(values.total);
        setStartedAt(new Date(values.startedAt));
        setShowStartPicker(false);
    }

    /** Which parts the reader changed since the fields opened. */
    function changed() {
        return {
            pages:
                current !== initial.current.current ||
                total !== initial.current.total,
            startedAt:
                startedAt.toISOString() !==
                new Date(initial.current.startedAt).toISOString(),
        };
    }

    /** The pages to save, null when none is typed, or an error to show. */
    function pages(): { pages: Pages | null } | { error: string } {
        const currentPage = toPage(current);
        const pageTotal = toPage(total);
        if (currentPage === null) return { pages: null };
        if (
            !isPage(currentPage, 0) ||
            (pageTotal !== null && !isPage(pageTotal, 1))
        ) {
            return { error: "Indique un nombre de pages valide." };
        }
        if (pageTotal !== null && currentPage > pageTotal) {
            return { error: "Ta page dépasse le nombre de pages du livre." };
        }
        return { pages: { current_page: currentPage, page_total: pageTotal } };
    }

    return {
        current,
        setCurrent,
        total,
        setTotal,
        startedAt,
        setStartedAt,
        showStartPicker,
        setShowStartPicker,
        reset,
        changed,
        pages,
    };
}

export type ReadingProgressFields = ReturnType<typeof useReadingProgressFields>;
