import { StyleSheet, View } from "react-native";
import { Spacing } from "../../constants/theme";
import type { ReadingTimer } from "../../hooks/reading/useReadingTimer";
import { TimerButton } from "./TimerButton";
import { TimerClock } from "./TimerClock";

type Props = {
    timer: ReadingTimer;
    onPause: () => void;
    onResume: () => void;
    onStop: () => void;
    onExpand: () => void;
};

/** The running timer of the book in progress; stopping asks for the page. */
export function ReadingTimerRow({
    timer,
    onPause,
    onResume,
    onStop,
    onExpand,
}: Readonly<Props>) {
    const paused = !timer.resumed_at;
    return (
        <View style={styles.row}>
            <TimerClock timer={timer} />
            <View style={styles.actions}>
                <TimerButton
                    compact
                    label="Plein écran"
                    icon="expand-outline"
                    onPress={onExpand}
                    accessibilityLabel="Ouvrir le chrono en plein écran"
                />
                <TimerButton
                    compact
                    label={paused ? "Reprendre" : "Pause"}
                    icon={paused ? "play" : "pause"}
                    onPress={paused ? onResume : onPause}
                    accessibilityLabel={
                        paused ? "Reprendre le chrono" : "Mettre le chrono en pause"
                    }
                />
                <TimerButton
                    compact
                    filled
                    label="Arrêter"
                    icon="stop"
                    onPress={onStop}
                    accessibilityLabel="Arrêter le chrono et noter ma page"
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: Spacing.xs,
        marginTop: Spacing.sm,
    },
    actions: { flexDirection: "row", gap: Spacing.xs },
});
