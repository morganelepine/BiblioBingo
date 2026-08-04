/** Compares two `major.minor.patch` version strings. Returns -1, 0 or 1. */
export function compareVersions(a: string, b: string): number {
    const partsA = a.split(".").map((part) => Number.parseInt(part, 10) || 0);
    const partsB = b.split(".").map((part) => Number.parseInt(part, 10) || 0);
    const length = Math.max(partsA.length, partsB.length);

    for (let i = 0; i < length; i++) {
        const numA = partsA[i] ?? 0;
        const numB = partsB[i] ?? 0;
        if (numA !== numB) return numA < numB ? -1 : 1;
    }
    return 0;
}

export function isVersionBelow(current: string, target: string): boolean {
    return compareVersions(current, target) < 0;
}
