import { StyleSheet, Text, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import { CardType } from "../../types";
import { CardIcon } from "./CardIcon";
import { CenteredModal } from "./CenteredModal";

type Props = {
    cardType: CardType | null;
    /** How many of this card type the user currently has available. */
    count: number;
    onClose: () => void;
};

/** One-glance "what's this card type, and how many do I have?" popup —
 * shared by the bingo grid's Joker badge (BingoDetailHero) and the
 * profile's Cards tab (CardTypeSection), so both read from the same
 * catalogue info + live count instead of two near-identical modals. */
export function CardInfoModal({ cardType, count, onClose }: Readonly<Props>) {
    const getCountMessage = (): string => {
        if (cardType?.coming_soon) return "Bientôt disponible";
        if (count > 1)
            return `Il te reste ${count} cartes "${cardType?.label}"`;
        if (count === 1) return `Il te reste une carte "${cardType?.label}"`;
        return `Tu n'as pas de cartes "${cardType?.label}"`;
    };

    return (
        <CenteredModal
            visible={cardType !== null}
            onClose={onClose}
            inset={Spacing.xxl}
        >
            <View style={styles.card}>
                {cardType && <CardIcon cardType={cardType} size={72} />}
                <Text style={styles.title}>{cardType?.label}</Text>
                <Text style={styles.description}>{cardType?.description}</Text>
                <Text style={styles.count}>{getCountMessage()}</Text>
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
        gap: Spacing.sm,
        alignItems: "center",
    },
    title: {
        textAlign: "center",
        fontSize: FontSize.body,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
    description: {
        textAlign: "center",
        fontSize: FontSize.bodySm,
        color: Colors.inkSecondary,
    },
    count: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkFaint,
        marginTop: Spacing.xs,
        textTransform: "uppercase",
        textAlign: "center",
    },
});
