import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontFamily,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import { CelebrationState } from "../../lib/celebration";

type Props = {
    state: CelebrationState;
    onClose: () => void;
};

export function CelebrationModal({ state, onClose }: Readonly<Props>) {
    return (
        <Modal
            visible={state !== null}
            animationType="fade"
            transparent
            onRequestClose={onClose}
            accessibilityViewIsModal
            statusBarTranslucent
        >
            <TouchableOpacity
                style={styles.overlay}
                activeOpacity={1}
                onPress={onClose}
                accessibilityLabel="Fermer"
                accessibilityRole="button"
            >
                <TouchableOpacity activeOpacity={1}>
                    <View style={styles.card}>
                        <Ionicons
                            name="rocket-outline"
                            size={40}
                            color={Colors.ink}
                        />
                        <Text style={styles.title}>Bravo !</Text>
                        <Text style={styles.subtitle}>
                            Tu as terminé la grille{" "}
                            <Text style={styles.bingoTitle}>
                                {state?.bingoTitle}
                            </Text>{" "}
                            en {state?.days}{" "}
                            {(state?.days ?? 0) > 1 ? "jours" : "jour"}
                        </Text>
                        {!!state?.badges.length && (
                            <View style={styles.badges}>
                                {state.badges.map((badge) => (
                                    <View
                                        key={badge.id}
                                        style={styles.badgeRow}
                                    >
                                        <Text style={styles.badgeLabel}>
                                            Badge «&nbsp;{badge.label}&nbsp;»
                                            débloqué
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        )}
                    </View>
                </TouchableOpacity>
            </TouchableOpacity>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: `${Colors.overlayScrim}66`,
        alignItems: "center",
        justifyContent: "center",
        padding: Spacing.xxl,
    },
    card: {
        backgroundColor: Colors.blockBlue,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        minWidth: "100%",
        gap: Spacing.xs,
        alignItems: "center",
    },
    icon: {
        fontSize: 44,
        marginBottom: Spacing.xxs,
    },
    title: {
        textAlign: "center",
        fontSize: FontSize.headline,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
    subtitle: {
        textAlign: "center",
        fontSize: FontSize.bodyXs,
        color: Colors.inkSecondary,
        lineHeight: 24,
        fontFamily: FontFamily.mono,
        textTransform: "uppercase",
        letterSpacing: 0.4,
    },
    bingoTitle: {
        textAlign: "center",
        color: Colors.ink,
        fontWeight: FontWeight.bold,
    },
    badges: {
        alignSelf: "stretch",
        marginTop: Spacing.sm,
        gap: Spacing.xs,
    },
    badgeRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: Spacing.xs,
        backgroundColor: Colors.surfaceSoft,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.xs,
        paddingHorizontal: Spacing.sm,
    },
    badgeLabel: {
        flexShrink: 1,
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.medium,
        color: Colors.textBlue,
        textAlign: "center",
    },
    closeButton: {
        alignSelf: "stretch",
        marginTop: Spacing.md,
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.sm,
        alignItems: "center",
    },
    closeText: {
        color: Colors.onPrimary,
        fontSize: FontSize.button,
        fontWeight: FontWeight.semibold,
        letterSpacing: -0.2,
    },
});
