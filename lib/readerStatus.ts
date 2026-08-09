import { ImageSourcePropType } from "react-native";

// Reader status ladder, keyed by total number of books read.
// Purely derived from the count (no persistence): unlike badges, a status isn't "earned and kept"
// It reflects the current count and can move in either direction if a book is ever un-marked as read.
const READER_STATUSES = [
    {
        threshold: 0,
        label: "Page blanche",
        image: require("../assets/reader-status/01-page-blanche.png"),
    },
    {
        threshold: 5,
        label: "Novice des lettres",
        image: require("../assets/reader-status/02-novice-des-lettres.png"),
    },
    {
        threshold: 20,
        label: "Apprenti·e copiste",
        image: require("../assets/reader-status/03-apprentie-copiste.png"),
    },
    {
        threshold: 40,
        label: "Scribe",
        image: require("../assets/reader-status/04-scribe.png"),
    },
    {
        threshold: 60,
        label: "Curieux·se des mots",
        image: require("../assets/reader-status/05-curieuse-des-mots.png"),
    },
    {
        threshold: 80,
        label: "Bibliophile",
        image: require("../assets/reader-status/06-bibliophile.png"),
    },
    {
        threshold: 100,
        label: "Autorité des pages",
        image: require("../assets/reader-status/07-autorite-des-pages.png"),
    },
    {
        threshold: 120,
        label: "Rat de bibliothèque",
        image: require("../assets/reader-status/08-rat-de-bibliotheque.png"),
    },
    {
        threshold: 140,
        label: "Archiviste",
        image: require("../assets/reader-status/09-archiviste.png"),
    },
    {
        threshold: 160,
        label: "Puits de science",
        image: require("../assets/reader-status/10-puits-de-science.png"),
    },
    {
        threshold: 180,
        label: "Mémoire des pages",
        image: require("../assets/reader-status/11-memoire-des-pages.png"),
    },
    {
        threshold: 200,
        label: "Encyclopédie vivante",
        image: require("../assets/reader-status/12-encyclopedie-vivante.png"),
    },
] as const;

export const READER_STATUS_IMAGES: ImageSourcePropType[] = READER_STATUSES.map(
    (status) => status.image,
);

export type ReaderStatus = {
    label: string;
    threshold: number;
    image: ImageSourcePropType;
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
        image: current.image,
        next: next ? { label: next.label, threshold: next.threshold } : null,
        progress: next
            ? (bookCount - current.threshold) /
              (next.threshold - current.threshold)
            : 1,
    };
}
