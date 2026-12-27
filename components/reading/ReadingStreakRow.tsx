import { Ionicons } from "@expo/vector-icons";
import { Alert, StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import { Colors, FontSize, FontWeight, Spacing } from "../../constants/theme";
import {
    useReadingStreak,
    useToggleReadToday,
} from "../../hooks/reading/useReadingStreak";
import { reportError } from "../../lib/reportError";
import { PillButton } from "../ui/PillButton";

const days = (count: number) => `${count} jour${count > 1 ? "s" : ""}`;

function streakText(current: number, readToday: boolean) {
    if (!readToday)
        return `${days(current)} d'affilée, à prolonger aujourd'hui`;
    return `${days(current)} d'affilée`;
}

export function ReadingStreakRow() {
    const { data: streak } = useReadingStreak();
    const toggle = useToggleReadToday();

    if (!streak) return null;
    const readToday = streak.read_today;

    async function handleToggle() {
        try {
            await toggle.mutateAsync(!readToday);
        } catch (error) {
            reportError("Error toggling today's reading:", error);
            Alert.alert(
                "Erreur",
                "Impossible d'enregistrer ta lecture du jour.",
            );
        }
    }

    return (
        <View style={styles.row}>
            {/* No streak yet: only the check-in button. */}
            {streak.current > 0 && (
                <View
                    style={styles.streak}
                    accessible
                    accessibilityLabel={`Série de lecture : ${streakText(
                        streak.current,
                        readToday,
                    )}. Record : ${days(streak.best)}`}
                >
                    <Ionicons
                        name="flame"
                        size={22}
                        color={Colors.ink}
                        accessible={false}
                    />
                    <View style={styles.texts}>
                        <Text style={styles.count}>
                            {streakText(streak.current, readToday)}
                        </Text>
                        {streak.best > 0 && (
                            <Text style={styles.best}>
                                Record : {days(streak.best)}
                            </Text>
                        )}
                    </View>
                </View>
            )}
            <PillButton
                label={readToday ? "J'ai lu" : "J'ai lu aujourd'hui"}
                icon={readToday ? "checkmark-circle" : "ellipse-outline"}
                variant={readToday ? "filled" : "outline"}
                disabled={toggle.isPending}
                onPress={() => void handleToggle()}
                accessibilityLabel="J'ai lu aujourd'hui"
                accessibilityRole="checkbox"
                accessibilityState={{ checked: readToday }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: Spacing.sm,
        paddingTop: Spacing.xs,
    },
    streak: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.xs,
        flexShrink: 1,
    },
    texts: { flexShrink: 1 },
    count: {
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
    },
    best: { fontSize: FontSize.caption, color: Colors.inkSecondary },
});
