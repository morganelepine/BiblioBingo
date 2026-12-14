import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    Spacing,
} from "../../constants/theme";
import { dayText, type MonthDaysViewProps } from "./monthDays";

const CHART_HEIGHT = 120;
// A check-in without pages still shows, as a stub.
const MIN_BAR_HEIGHT = 3;
// Axis ticks: few enough not to crowd 31 days.
const TICKS = new Set([1, 5, 10, 15, 20, 25, 30]);

/** The pages read each day of a month, one bar per day. */
export function MonthBarChart({
    days,
    selected,
    onSelect,
}: Readonly<MonthDaysViewProps>) {
    const max = Math.max(1, ...days.map((day) => day.pages ?? 0));

    return (
        <View>
            <View style={styles.plot}>
                {days.map((day) => {
                    const isSelected = selected === day.dayNumber;
                    const height =
                        day.pages === undefined
                            ? 0
                            : Math.max(
                                  MIN_BAR_HEIGHT,
                                  (day.pages / max) * CHART_HEIGHT,
                              );
                    return (
                        // The whole column is the target: a bar is too thin.
                        <TouchableOpacity
                            key={day.dayNumber}
                            style={styles.column}
                            onPress={() => onSelect(day.dayNumber)}
                            disabled={day.isFuture}
                            accessibilityRole="button"
                            accessibilityLabel={`${day.label} : ${dayText(day)}`}
                            accessibilityState={{
                                selected: isSelected,
                                disabled: day.isFuture,
                            }}
                        >
                            <View
                                style={[
                                    styles.bar,
                                    { height },
                                    isSelected && styles.selectedBar,
                                ]}
                            />
                        </TouchableOpacity>
                    );
                })}
            </View>
            <View
                style={styles.axis}
                importantForAccessibility="no-hide-descendants"
            >
                {days.map((day) => (
                    // Wider than its column: two digits overflow it, centred.
                    <View key={day.dayNumber} style={styles.tickSlot}>
                        <Text style={styles.tick} numberOfLines={1}>
                            {TICKS.has(day.dayNumber) ? day.dayNumber : ""}
                        </Text>
                    </View>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    plot: {
        height: CHART_HEIGHT,
        flexDirection: "row",
        alignItems: "flex-end",
        gap: 2,
        borderBottomWidth: 1,
        borderBottomColor: Colors.hairline,
    },
    column: { flex: 1, height: "100%", justifyContent: "flex-end" },
    bar: {
        backgroundColor: Colors.blockYellow,
        borderTopLeftRadius: BorderRadius.xs,
        borderTopRightRadius: BorderRadius.xs,
    },
    selectedBar: { backgroundColor: Colors.textYellow },
    axis: { flexDirection: "row", gap: 2, marginTop: Spacing.xxs },
    tickSlot: { flex: 1, alignItems: "center" },
    tick: {
        width: 24,
        textAlign: "center",
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodyXxs,
        color: Colors.inkFaint,
    },
});
