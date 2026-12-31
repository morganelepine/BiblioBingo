/** Without accents, for matching what someone typed. */
export function stripAccents(text: string): string {
    return text.normalize("NFD").replaceAll(/[\u0300-\u036f]/g, "");
}

/** Whether `text` contains `query`, whatever the case and the accents. */
export function matchesSearch(text: string, query: string): boolean {
    const simplify = (value: string) => stripAccents(value).toLowerCase();
    return simplify(text).includes(simplify(query.trim()));
}
