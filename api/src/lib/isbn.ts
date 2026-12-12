// Accepts ISBN-10 or ISBN-13, with or without hyphens or spaces.
// Returns the ISBN-13, or null when the format or the check digit is wrong.
export function toIsbn13(input: string): string | null {
    const raw = input.replace(/[\s-]/g, "").toUpperCase();
    if (/^97[89]\d{10}$/.test(raw)) {
        return isbn13CheckDigit(raw.slice(0, 12)) === raw[12] ? raw : null;
    }
    if (/^\d{9}[\dX]$/.test(raw) && isValidIsbn10(raw)) {
        const base = `978${raw.slice(0, 9)}`;
        return base + isbn13CheckDigit(base);
    }
    return null;
}

// The first valid ISBN of a list, as an ISBN-13 (sources mix 10 and 13).
export function firstIsbn13(values: string[]): string | null {
    for (const value of values) {
        const isbn = toIsbn13(value);
        if (isbn) return isbn;
    }
    return null;
}

function isbn13CheckDigit(first12: string): string {
    const sum = [...first12].reduce(
        (acc, digit, index) => acc + Number(digit) * (index % 2 ? 3 : 1),
        0,
    );
    return String((10 - (sum % 10)) % 10);
}

function isValidIsbn10(raw: string): boolean {
    const sum = [...raw].reduce(
        (acc, char, index) =>
            acc + (char === "X" ? 10 : Number(char)) * (10 - index),
        0,
    );
    return sum % 11 === 0;
}
