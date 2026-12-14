import { StyleSheet, View } from "react-native";
import { Spacing } from "../../constants/theme";
import { PillButton } from "../ui/PillButton";

type Props = {
    years: number[];
    selected: number;
    onSelect: (year: number) => void;
};

/** The year the stats cover; hidden while there is only one. */
export function YearPills({ years, selected, onSelect }: Readonly<Props>) {
    if (years.length < 2) return null;
    return (
        <View style={styles.row}>
            {years.map((year) => {
                const isSelected = year === selected;
                return (
                    <PillButton
                        key={year}
                        label={String(year)}
                        variant={isSelected ? "filled" : "outline"}
                        onPress={() => onSelect(year)}
                        accessibilityLabel={`Stats ${year}`}
                        accessibilityState={{ selected: isSelected }}
                    />
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: Spacing.xs,
        marginBottom: Spacing.md,
    },
});
