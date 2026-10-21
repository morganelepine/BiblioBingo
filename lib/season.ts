export type Season = "christmas";

// Lets a dev preview a season out of its dates; ignored in release builds.
const DEV_SEASON_OVERRIDE = __DEV__
    ? (process.env.EXPO_PUBLIC_SEASON as Season | undefined)
    : undefined;

/** Seasonal theme active on `date` (device local time): Christmas runs Nov 1 → Dec 31. */
export function getSeason(date: Date = new Date()): Season | null {
    if (DEV_SEASON_OVERRIDE) return DEV_SEASON_OVERRIDE;
    const month = date.getMonth();
    return month === 10 || month === 11 ? "christmas" : null;
}
