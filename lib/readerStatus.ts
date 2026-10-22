import { ImageSourcePropType } from "react-native";
import { Season, withSeasonalOverrides } from "./season";

// Reader status ladder, keyed by total number of books read.
// Purely derived from the count (no persistence): unlike badges, a status isn't "earned and kept"
// It reflects the current count and can move in either direction if a book is ever un-marked as read.
const READER_STATUSES = [
    {
        threshold: 0,
        label: "Page blanche",
        code: "page-blanche",
    },
    {
        threshold: 5,
        label: "Novice des lettres",
        code: "novice-des-lettres",
    },
    {
        threshold: 20,
        label: "Apprenti·e copiste",
        code: "apprentie-copiste",
    },
    {
        threshold: 40,
        label: "Scribe",
        code: "scribe",
    },
    {
        threshold: 60,
        label: "Curieux·se des mots",
        code: "curieuse-des-mots",
    },
    {
        threshold: 80,
        label: "Bibliophile",
        code: "bibliophile",
    },
    {
        threshold: 100,
        label: "Autorité des pages",
        code: "autorite-des-pages",
    },
    {
        threshold: 120,
        label: "Rat de bibliothèque",
        code: "rat-de-bibliotheque",
    },
    {
        threshold: 140,
        label: "Archiviste",
        code: "archiviste",
    },
    {
        threshold: 160,
        label: "Puits de science",
        code: "puits-de-science",
    },
    {
        threshold: 180,
        label: "Mémoire des pages",
        code: "memoire-des-pages",
    },
    {
        threshold: 200,
        label: "Encyclopédie vivante",
        code: "encyclopedie-vivante",
    },
] as const;

const BASE_IMAGES: Record<string, ImageSourcePropType> = {
    "page-blanche": require("../assets/reader-status/01-page-blanche.png"),
    "novice-des-lettres": require("../assets/reader-status/02-novice-des-lettres.png"),
    "apprentie-copiste": require("../assets/reader-status/03-apprentie-copiste.png"),
    scribe: require("../assets/reader-status/04-scribe.png"),
    "curieuse-des-mots": require("../assets/reader-status/05-curieuse-des-mots.png"),
    bibliophile: require("../assets/reader-status/06-bibliophile.png"),
    "autorite-des-pages": require("../assets/reader-status/07-autorite-des-pages.png"),
    "rat-de-bibliotheque": require("../assets/reader-status/08-rat-de-bibliotheque.png"),
    archiviste: require("../assets/reader-status/09-archiviste.png"),
    "puits-de-science": require("../assets/reader-status/10-puits-de-science.png"),
    "memoire-des-pages": require("../assets/reader-status/11-memoire-des-pages.png"),
    "encyclopedie-vivante": require("../assets/reader-status/12-encyclopedie-vivante.png"),
};

// Statuses without Christmas artwork keep their base image during the season.
const CHRISTMAS_IMAGES: Record<string, ImageSourcePropType> = {
    "page-blanche": require("../assets/reader-status/christmas/01-page-blanche.png"),
    "novice-des-lettres": require("../assets/reader-status/christmas/02-novice-des-lettres.png"),
    "apprentie-copiste": require("../assets/reader-status/christmas/03-apprentie-copiste.png"),
    scribe: require("../assets/reader-status/christmas/04-scribe.png"),
    "curieuse-des-mots": require("../assets/reader-status/christmas/05-curieuse-des-mots.png"),
    bibliophile: require("../assets/reader-status/christmas/06-bibliophile.png"),
    "autorite-des-pages": require("../assets/reader-status/christmas/07-autorite-des-pages.png"),
    "rat-de-bibliotheque": require("../assets/reader-status/christmas/08-rat-de-bibliotheque.png"),
};

const getImages = withSeasonalOverrides(BASE_IMAGES, {
    christmas: CHRISTMAS_IMAGES,
});

export function getReaderStatusImages(
    season: Season | null,
): ImageSourcePropType[] {
    return Object.values(getImages(season));
}

export type ReaderStatus = {
    label: string;
    threshold: number;
    image: ImageSourcePropType;
    next: { label: string; threshold: number } | null;
    /** Progress towards `next`, in [0, 1]. 1 when there's no next tier. */
    progress: number;
};

export function getReaderStatus(
    bookCount: number,
    season: Season | null,
): ReaderStatus {
    let currentIndex = 0;
    for (let i = 0; i < READER_STATUSES.length; i++) {
        if (bookCount >= READER_STATUSES[i].threshold) currentIndex = i;
    }
    const current = READER_STATUSES[currentIndex];
    const next = READER_STATUSES[currentIndex + 1] ?? null;

    return {
        label: current.label,
        threshold: current.threshold,
        image: getImages(season)[current.code],
        next: next ? { label: next.label, threshold: next.threshold } : null,
        progress: next
            ? (bookCount - current.threshold) /
              (next.threshold - current.threshold)
            : 1,
    };
}
