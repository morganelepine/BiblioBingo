import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
    Colors,
    FontFamily,
    FontSize,
    Spacing,
} from "../../../constants/theme";
import { Bingo } from "../../../types";
import { BingoCard } from "./BingoCard";

type Props = {
    bingos: Bingo[];
    onPress: (bingo: Bingo) => void;
};

export function ExpiredBingosSection({ bingos, onPress }: Readonly<Props>) {
    const [expanded, setExpanded] = useState(false);

    if (bingos.length === 0) return null;

    return (
        <View style={styles.section}>
            <TouchableOpacity
                style={styles.toggle}
                onPress={() => setExpanded((v) => !v)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={
                    expanded
                        ? "Masquer les grilles expirées"
                        : `Voir les grilles expirées (${bingos.length})`
                }
                accessibilityState={{ expanded }}
            >
                <Text style={styles.toggleText}>
                    {expanded ? "Masquer" : "Voir"} les grilles expirées (
                    {bingos.length})
                </Text>
                <Ionicons
                    name={expanded ? "chevron-up" : "chevron-down"}
                    size={13}
                    color={Colors.ink}
                    style={styles.toggleIcon}
                />
            </TouchableOpacity>

            {expanded &&
                bingos.map((bingo) => (
                    <BingoCard key={bingo.id} bingo={bingo} onPress={onPress} />
                ))}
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
