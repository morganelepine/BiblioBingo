import { Ionicons } from "@expo/vector-icons";
import { ReactNode, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Colors, FontFamily, FontSize, Spacing } from "../../constants/theme";

type Props = {
    /** e.g. "les grilles expirées" or "les livres lus en 2025"
     * Plugged into both the "Voir …" and "Masquer …" labels. */
    label: string;
    count: number;
    children: ReactNode;
};

/** Collapsed-by-default "Voir/Masquer {label} (N)" section,
 * shared by ExpiredBingosSection and the past-year book groupings in Bibli. */
export function CollapsibleSection({
    label,
    count,
    children,
}: Readonly<Props>) {
    const [expanded, setExpanded] = useState(false);

    if (count === 0) return null;

    return (
        <View style={styles.section}>
            <TouchableOpacity
                style={styles.toggle}
                onPress={() => setExpanded((v) => !v)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={
                    expanded ? `Masquer ${label}` : `Voir ${label} (${count})`
                }
                accessibilityState={{ expanded }}
            >
                <Text style={styles.toggleText}>
                    {expanded ? "Masquer" : "Voir"} {label} ({count})
                </Text>
                <Ionicons
                    name={expanded ? "chevron-up" : "chevron-down"}
                    size={13}
                    color={Colors.ink}
                    style={styles.toggleIcon}
                />
            </TouchableOpacity>

            {expanded && children}
        </View>
    );
}

const styles = StyleSheet.create({
    section: {
        marginTop: Spacing.sm,
        gap: Spacing.xs,
    },
    toggle: {
        flexDirection: "row",
        justifyContent: "center",
        gap: Spacing.xxs,
        paddingVertical: Spacing.xs,
    },
    toggleText: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkFaint,
        letterSpacing: 0.4,
        textTransform: "uppercase",
    },
    toggleIcon: {
        opacity: 0.45,
    },
});
