import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { GridSize } from "../../../types";
import { ModalSheet } from "../../ui/ModalSheet";

export const GRID_LEVELS: {
    size: GridSize;
    name: string;
    subtitle: string;
    color: string;
}[] = [
    {
        size: 12,
        name: "Le chapitre",
        subtitle: "12 cases = 1 livre par mois",
        color: Colors.blockYellow,
    },
    {
        size: 24,
        name: "La nouvelle",
        subtitle: "24 cases = 2 livres par mois",
        color: Colors.blockOrange,
    },
    {
        size: 36,
        name: "Le roman",
        subtitle: "36 cases = 3 livres par mois",
        color: Colors.blockGreen,
    },
    {
        size: 48,
        name: "La saga",
        subtitle: "48 cases = 4 livres par mois",
        color: Colors.blockMauve,
    },
    {
        size: 60,
        name: "La bibliothèque",
        subtitle: "60 cases = 5 livres par mois",
        color: Colors.blockBlue,
    },
];

type Props = {
    visible: boolean;
    onSelect: (size: GridSize) => void;
    onClose: () => void;
    excludeSize?: GridSize;
};

export function SizePickerModal({
    visible,
    onSelect,
    onClose,
    excludeSize,
}: Readonly<Props>) {
    return (
        <ModalSheet visible={visible} onClose={onClose}>
            <View style={styles.content}>
                <Text style={styles.heading}>Modifie ton challenge</Text>

                {GRID_LEVELS.map(({ size, name, subtitle, color }) => {
                    const isCurrent = size === excludeSize;

                    return (
                        <TouchableOpacity
                            key={size}
                            style={[
                                styles.option,
                                {
                                    backgroundColor: isCurrent
                                        ? Colors.surfaceSoft
                                        : color,
                                },
                            ]}
                            onPress={() => onSelect(size)}
                            disabled={isCurrent}
                            activeOpacity={0.7}
                            accessibilityRole="button"
                            accessibilityLabel={
                                isCurrent
                                    ? `${name} — ${subtitle} — challenge actuel`
                                    : `${name} — ${subtitle}`
                            }
                            accessibilityState={{ disabled: isCurrent }}
                        >
                            <Text
                                style={[
                                    styles.optionName,
                                    isCurrent && styles.optionTextMuted,
                                ]}
                            >
                                {name}
                                {isCurrent ? " · Actuel" : ""}
                            </Text>
                            <Text
                                style={[
                                    styles.optionSubtitle,
                                    isCurrent && styles.optionTextMuted,
                                ]}
                            >
                                {subtitle}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </ModalSheet>
    );
}

const styles = StyleSheet.create({
    content: {
        padding: Spacing.lg,
        paddingTop: 0,
        gap: Spacing.md,
    },
    heading: {
        fontSize: FontSize.headline,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        textAlign: "center",
    },
    option: {
        borderRadius: BorderRadius.lg,
        padding: Spacing.sm,
    },
    optionName: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodySm,
        color: Colors.ink,
        marginBottom: 6,
        textTransform: "uppercase",
        textAlign: "center",
    },
    optionSubtitle: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkMuted,
        letterSpacing: 0.4,
        textTransform: "uppercase",
        textAlign: "center",
    },
    optionTextMuted: {
        color: Colors.inkFaint,
    },
});
