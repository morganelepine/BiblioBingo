import type { BookFormat, WorkEdition } from "../../../types";

export const FORMAT_LABELS: Record<BookFormat, string> = {
    pocket: "Poche",
    paperback: "Broché",
    hardcover: "Relié",
    ebook: "Numérique",
    audiobook: "Audio",
    other: "Autre format",
};

/** "Gallimard · Folio · Poche · 2019", to tell editions apart. */
export function editionSummary(edition: WorkEdition) {
    return [
        edition.publisher,
        edition.collection,
        edition.format ? FORMAT_LABELS[edition.format] : null,
        edition.published_year,
    ]
        .filter(Boolean)
        .join(" · ");
}
