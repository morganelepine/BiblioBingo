import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { StatsSectionCard } from "./StatsSectionCard";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";

const MONTH_INITIALS = [
    "J",
    "F",
    "M",
    "A",
    "M",
    "J",
    "J",
    "A",
    "S",
    "O",
    "N",
    "D",
];
const MONTH_NAMES = [
    "Janvier",
    "Février",
    "Mars",
    "Avril",
    "Mai",
    "Juin",
    "Juillet",
    "Août",
    "Septembre",
    "Octobre",
    "Novembre",
    "Décembre",
];
const MAX_BAR_HEIGHT = 96;

type Props = {
    year: number;
    /** Books read per month, index 0 = January — see `countBooksByMonth`. */
    counts: number[];
    onYearChange: (year: number) => void;
    canGoToPreviousYear: boolean;
    canGoToNextYear: boolean;
};

type LabelProps = Pick<
    Props,
    "year" | "onYearChange" | "canGoToPreviousYear" | "canGoToNextYear"
>;

export function BooksByMonthChart({
    year,
    counts,
    onYearChange,
    canGoToPreviousYear,
    canGoToNextYear,
}: Readonly<Props>) {
    const max = Math.max(...counts, 1);

    return (
        <StatsSectionCard
            label={Label({
                year,
                onYearChange,
                canGoToPreviousYear,
                canGoToNextYear,
            })}
        >
            <View style={styles.chart}>
                {counts.map((count, month) => (
                    <View
                        key={MONTH_NAMES[month]}
                        style={styles.column}
                        accessible
                        accessibilityLabel={`${MONTH_NAMES[month]} : ${count} ${
                            count < 2 ? "livre" : "livres"
                        }`}
                    >
                        {count > 0 && <Text style={styles.count}>{count}</Text>}
                        <View
                            style={[
                                styles.bar,
                                {
                                    height: Math.max(
                                        (count / max) * MAX_BAR_HEIGHT,
                                        3,
                                    ),
                                    backgroundColor:
                                        count > 0
                                            ? Colors.blockPink
                                            : Colors.hairline,
                                },
                            ]}
                        />
                        <Text style={styles.monthLabel}>
                            {MONTH_INITIALS[month]}
                        </Text>
                    </View>
                ))}
            </View>
        </StatsSectionCard>
    );
}

function Label({
    year,
    onYearChange,
    canGoToPreviousYear,
    canGoToNextYear,
}: Readonly<LabelProps>) {
    return (
        <View style={styles.header}>
            <TouchableOpacity
                onPress={() => onYearChange(year - 1)}
                disabled={!canGoToPreviousYear}
                accessibilityRole="button"
                accessibilityLabel="Année précédente"
            >
                <Ionicons
                    name="chevron-back"
                    size={16}
                    color={canGoToPreviousYear ? Colors.ink : Colors.hairline}
                />
            </TouchableOpacity>
            <Text style={styles.title}>Livres lus par mois — {year}</Text>
            <TouchableOpacity
                onPress={() => onYearChange(year + 1)}
                disabled={!canGoToNextYear}
                accessibilityRole="button"
                accessibilityLabel="Année suivante"
            >
                <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={canGoToNextYear ? Colors.ink : Colors.hairline}
                />
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: Spacing.md,
        marginBottom: Spacing.md,
    },
    title: {
        fontFamily: FontFamily.mono,
        fontSize: 13,
        color: Colors.ink,
        textTransform: "uppercase",
        letterSpacing: 0.4,
        textAlign: "center",
        marginBottom: Spacing.micro,
    },
    chart: {
        flexDirection: "row",
        alignItems: "flex-end",
        justifyContent: "space-between",
    },
    column: {
        flex: 1,
        alignItems: "center",
        gap: Spacing.xxs,
    },
    count: {
        fontSize: FontSize.caption,
        fontWeight: FontWeight.bold,
        color: Colors.inkSecondary,
    },
    bar: {
        width: 12,
        borderTopLeftRadius: BorderRadius.xs,
        borderTopRightRadius: BorderRadius.xs,
    },
    monthLabel: {
        fontFamily: FontFamily.mono,
        fontSize: 10,
        color: Colors.inkFaint,
        textTransform: "uppercase",
    },
});
