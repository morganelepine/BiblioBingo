// Reader status ladder, keyed by total number of books read.
// Purely derived from the count (no persistence): unlike badges, a status isn't "earned and kept"
// It reflects the current count and can move in either direction if a book is ever un-marked as read.
const READER_STATUSES = [
    { threshold: 0, label: "Page blanche" },
    { threshold: 5, label: "Premier chapitre" },
    { threshold: 20, label: "Apprenti·e copiste" },
    { threshold: 40, label: "Scribe" },
    { threshold: 60, label: "Curieux·se des mots" },
    { threshold: 80, label: "Bibliophile" },
    { threshold: 100, label: "Autorité des pages" },
    { threshold: 120, label: "Rat de bibliothèque" },
    { threshold: 140, label: "Archiviste" },
    { threshold: 160, label: "Puits de science" },
    { threshold: 180, label: "Mémoire des pages" },
    { threshold: 200, label: "Encyclopédie vivante" },
] as const;

export type ReaderStatus = {
    label: string;
    threshold: number;
    next: { label: string; threshold: number } | null;
    /** Progress towards `next`, in [0, 1]. 1 when there's no next tier. */
    progress: number;
};

export function getReaderStatus(bookCount: number): ReaderStatus {
    let currentIndex = 0;
    for (let i = 0; i < READER_STATUSES.length; i++) {
        if (bookCount >= READER_STATUSES[i].threshold) currentIndex = i;
    }
    const current = READER_STATUSES[currentIndex];
    const next = READER_STATUSES[currentIndex + 1] ?? null;

    return {
        label: current.label,
        threshold: current.threshold,
        next: next ? { label: next.label, threshold: next.threshold } : null,
        progress: next
            ? (bookCount - current.threshold) /
              (next.threshold - current.threshold)
            : 1,
    };
}
