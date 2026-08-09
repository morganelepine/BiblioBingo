import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { ThemeRecommendation } from "../../../types";
import { CenteredModal } from "../../ui/CenteredModal";

type Props = {
    reco: ThemeRecommendation | null;
    onClose: () => void;
};

/** One-shot "here's your recommendation" popup shown right after spending a Reco card (see PlayRecoModal).
 * The recommendation is never written onto the case — see use_reco_card —
 * so once closed it's only visible again by reopening this same card as "used" from the profile's Cards tab (UsedCardModal). */
export function RecoRevealModal({ reco, onClose }: Readonly<Props>) {
    return (
        <CenteredModal visible={reco !== null} onClose={onClose}>
            <View style={styles.card}>
                <Text style={styles.eyebrow}>Ta recommandation</Text>
                <Text style={styles.theme}>{reco?.theme_label}</Text>
                <Ionicons
                    name="arrow-down-outline"
                    size={26}
                    color={Colors.textGreen}
                />

                <Text style={styles.book}>{reco?.recommended_book_title}</Text>
                {reco?.recommended_book_author ? (
                    <Text style={styles.author}>
                        de {reco.recommended_book_author}
                    </Text>
                ) : null}
                <TouchableOpacity
                    style={styles.closeButton}
                    onPress={onClose}
                    accessibilityRole="button"
                    accessibilityLabel="Fermer"
                >
                    <Text style={styles.closeButtonText}>Fermer</Text>
                </TouchableOpacity>
            </View>
        </CenteredModal>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.canvas,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        width: "100%",
        gap: Spacing.xs,
        alignItems: "center",
    },
    eyebrow: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodySm,
        color: Colors.textGreen,
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
    theme: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkMuted,
        fontWeight: FontWeight.medium,
        textTransform: "uppercase",
        letterSpacing: 0.5,
        textAlign: "center",
        marginTop: Spacing.xs,
    },
    book: {
        textAlign: "center",
        fontSize: FontSize.body,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
    author: { fontSize: FontSize.bodySm, color: Colors.inkSecondary },
    closeButton: {
        backgroundColor: Colors.blockGreen,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.xl,
        marginTop: Spacing.sm,
    },
    closeButtonText: {
        color: Colors.primary,
        fontSize: FontSize.button,
        fontWeight: FontWeight.semibold,
        letterSpacing: -0.2,
    },
});
