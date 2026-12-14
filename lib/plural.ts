/** "1 page", "3 pages". */
export const plural = (count: number, word: string) =>
    `${count} ${word}${count > 1 ? "s" : ""}`;

/** "1 page lue", "3 pages lues". */
export const pagesRead = (count: number) =>
    `${plural(count, "page")} ${count > 1 ? "lues" : "lue"}`;
