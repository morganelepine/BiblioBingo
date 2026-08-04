export function pick<T>(val: T | T[] | null | undefined): T | undefined {
    if (!val) return undefined;
    return Array.isArray(val) ? val[0] : val;
}
