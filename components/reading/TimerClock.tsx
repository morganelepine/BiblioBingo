import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import {
    timerElapsedMs,
    type ReadingTimer,
} from "../../hooks/reading/useReadingTimer";
import { formatClock, formatDuration } from "../../lib/date";

type Props = {
    timer: ReadingTimer;
    /** The full-screen timer's size. */
    large?: boolean;
};

/** Re-renders every second while running, and only itself. */
export function TimerClock({ timer, large = false }: Readonly<Props>) {
    const running = !!timer.resumed_at;
    const [now, setNow] = useState(Date.now);

    useEffect(() => {
        setNow(Date.now());
        if (!running) return;
        const interval = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(interval);
    }, [running]);

    const elapsed = timerElapsedMs(timer, now);
    // No live region: a screen reader would read it out every second.
    return (
        <View
            style={large && styles.centered}
            accessible
            accessibilityRole="timer"
            accessibilityLabel={`Chrono${running ? "" : " en pause"} : ${formatDuration(elapsed / 1000)}`}
        >
            <Text
                style={[styles.clock, large && styles.largeClock]}
                adjustsFontSizeToFit
                numberOfLines={1}
            >
                {formatClock(elapsed)}
            </Text>
            {/* Full screen, the state is also told by its background colour. */}
            {large ? (
                <Text style={[styles.paused, styles.largePaused]}>
                    {running ? "En cours" : "En pause"}
                </Text>
            ) : (
                !running && <Text style={styles.paused}>En pause</Text>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    centered: { alignItems: "center", gap: Spacing.xs },
    clock: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodyXl,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
    largeClock: { fontSize: FontSize.displayLg },
    paused: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkSecondary,
        textTransform: "uppercase",
    },
    largePaused: { fontSize: FontSize.bodySm, letterSpacing: 0.6 },
});
