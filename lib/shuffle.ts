function mulberry32(seed: number): () => number {
    return function () {
        seed = Math.trunc(seed + 0x6d2b79f5);
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function uuidToSeed(uuid: string): number {
    const hex = uuid.replaceAll("-", "").slice(0, 8);
    return Number.parseInt(hex, 16);
}

export function seededShuffle<T>(arr: T[], seed: number): T[] {
    const result = [...arr];
    const rand = mulberry32(seed);
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}
