import { StyleSheet, Text, View } from "react-native";
import { SectionCard } from "../ui/SectionCard";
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
};

export function BooksByMonthChart({ year, counts }: Readonly<Props>) {
    const max = Math.max(...counts, 1);

    return (
        <SectionCard label={`Livres lus par mois`}>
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
                                            ? Colors.blockBlue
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
        </SectionCard>
    );
}

const styles = StyleSheet.create({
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
