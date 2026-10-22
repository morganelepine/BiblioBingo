import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

export type Season = "christmas";

// Lets a dev preview a season out of its dates; ignored in release builds.
const DEV_SEASON_OVERRIDE = __DEV__
    ? (process.env.EXPO_PUBLIC_SEASON as Season | undefined)
    : undefined;

const OPT_OUT_STORAGE_KEY = "seasonal_mode_disabled";

/** Season the calendar is in (device local time), regardless of the user's
 * preference: Christmas runs Nov 1 → Dec 31. */
export function getCalendarSeason(date: Date = new Date()): Season | null {
    if (DEV_SEASON_OVERRIDE) return DEV_SEASON_OVERRIDE;
    const month = date.getMonth();
    return month === 10 || month === 11 ? "christmas" : null;
}

let optedOut = false;
let listeners: (() => void)[] = [];

function subscribe(listener: () => void): () => void {
    listeners.push(listener);
    return () => {
        listeners = listeners.filter((l) => l !== listener);
    };
}

/** Seasonal theme to display: the calendar season, unless the user turned it off. */
export function getSeason(): Season | null {
    return optedOut ? null : getCalendarSeason();
}

/** Reactive `getSeason()`: re-renders when the user toggles the seasonal mode. */
export function useSeason(): Season | null {
    return useSyncExternalStore(subscribe, getSeason);
}

/** Reads the stored opt-out. Meant to be awaited once at startup, before the
 * first screen shows, so an opted-out user never sees a seasonal flash. */
export async function loadSeasonalModePreference(): Promise<void> {
    optedOut = (await AsyncStorage.getItem(OPT_OUT_STORAGE_KEY)) === "1";
    listeners.forEach((l) => l());
}

export async function setSeasonalModeEnabled(enabled: boolean): Promise<void> {
    optedOut = !enabled;
    listeners.forEach((l) => l());
    await (enabled
        ? AsyncStorage.removeItem(OPT_OUT_STORAGE_KEY)
        : AsyncStorage.setItem(OPT_OUT_STORAGE_KEY, "1"));
}

/** Precomputes, for each season, `base` with that season's artwork layered on
 * top by code (entries without a seasonal version keep their base image), and
 * returns a lookup by season. */
export function withSeasonalOverrides<T>(
    base: Record<string, T>,
    overrides: Partial<Record<Season, Record<string, T>>>,
): (season: Season | null) => Record<string, T> {
    const bySeason = new Map<Season, Record<string, T>>(
        (Object.keys(overrides) as Season[]).map((season) => [
            season,
            { ...base, ...overrides[season] },
        ]),
    );
    return (season) => (season && bySeason.get(season)) || base;
}
