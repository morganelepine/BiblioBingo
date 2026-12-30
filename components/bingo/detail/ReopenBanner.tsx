import { StyleSheet, TouchableOpacity, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { LATE_CARD } from "../../ui/CardIcon";
import { PlayingCard } from "../../ui/PlayingCard";
import { Text } from "../../ui/Text";

type Props = {
    onPress: () => void;
    isPending: boolean;
};

/** Offers a "late" card on an expired grid. */
export function ReopenBanner({ onPress, isPending }: Readonly<Props>) {
    return (
        <TouchableOpacity
            style={styles.banner}
            onPress={onPress}
            disabled={isPending}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Jouer une carte Retardataire pour rouvrir cette grille pendant 1 mois"
            accessibilityState={{ disabled: isPending, busy: isPending }}
        >
            <View style={styles.card}>
                <PlayingCard cardType={LATE_CARD} width={44} />
            </View>
            <View style={styles.texts}>
                <Text style={styles.title}>Grille expirée</Text>
                <Text style={styles.description}>
                    {"Rouvre-la pendant 1\u00A0mois"}
                </Text>
            </View>
            <Text style={styles.play}>Jouer</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    banner: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.md,
        marginHorizontal: Spacing.md,
        marginBottom: Spacing.md,
        paddingVertical: Spacing.xs,
        paddingHorizontal: Spacing.md,
        backgroundColor: Colors.surfaceSoft,
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.sm,
    },
    card: { transform: [{ rotate: "-6deg" }] },
    texts: { flex: 1, gap: Spacing.xxs },
    title: {
        fontSize: FontSize.bodySm,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
    },
    description: { fontSize: FontSize.bodyXs, color: Colors.inkSubtle },
    play: {
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
});
