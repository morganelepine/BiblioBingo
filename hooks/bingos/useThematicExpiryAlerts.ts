import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect } from "react";
import { AppAlert } from "../../lib/appAlert";
import { isBingoComplete } from "../../lib/bingo";
import { getDaysUntil } from "../../lib/date";
import { Bingo } from "../../types";

const MONTH_THRESHOLD_DAYS = 30;
const WEEK_THRESHOLD_DAYS = 7;

type Threshold = "month" | "week";

function storageKey(bingoId: string, threshold: Threshold): string {
    return `thematic_expiry_alert:${bingoId}:${threshold}`;
}

async function shownAlready(
    bingoId: string,
    threshold: Threshold,
): Promise<boolean> {
    const value = await AsyncStorage.getItem(storageKey(bingoId, threshold));
    return value === "1";
}

async function markShown(bingoId: string, threshold: Threshold) {
    await AsyncStorage.setItem(storageKey(bingoId, threshold), "1");
}

async function maybeAlert(bingo: Bingo, threshold: Threshold) {
    if (await shownAlready(bingo.id, threshold)) return;

    const [title, message] =
        threshold === "week"
            ? [
                  "Dernière ligne droite !",
                  `Il te reste moins d'une semaine pour terminer la grille "${bingo.title}"`,
              ]
            : [
                  "Bientôt la fin !",
                  `Il te reste moins d'un mois pour terminer la grille "${bingo.title}"`,
              ];

    AppAlert.alert(title, message);
    await markShown(bingo.id, threshold);
}

/**
 * Shows a one-off native alert the first time a thematic bingo crosses under one month,
 * then again the first time it crosses under one week, before it expires, unless the grid is already complete.
 * Each threshold is only ever shown once per grid (tracked in AsyncStorage),
 * so re-opening the app doesn't repeat it.
 */
export function useThematicExpiryAlerts(bingos: Bingo[] | undefined) {
    useEffect(() => {
        if (!bingos) return;

        const thematicBingos = bingos.filter(
            (b) =>
                b.kind === "thematic" && b.valid_until && !isBingoComplete(b),
        );

        thematicBingos.forEach((bingo) => {
            const daysLeft = getDaysUntil(bingo.valid_until!);
            if (daysLeft < 0) return;

            if (daysLeft < WEEK_THRESHOLD_DAYS) {
                maybeAlert(bingo, "week");
            } else if (daysLeft < MONTH_THRESHOLD_DAYS) {
                maybeAlert(bingo, "month");
            }
        });
    }, [bingos]);
}
