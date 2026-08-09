import { StyleSheet, Text, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { CardType } from "../../../types";
import { CenteredModal } from "../../ui/CenteredModal";

type Props = {
    visible: boolean;
    onClose: () => void;
    cardType: CardType | undefined;
    count: number;
};

/** Explains what the Joker badge in the bingo header means, on tap. */
export function JokerInfoModal({
    visible,
    onClose,
    cardType,
    count,
}: Readonly<Props>) {
    return (
        <CenteredModal visible={visible} onClose={onClose}>
            <View style={styles.card}>
                <Text style={styles.icon}>{cardType?.icon ?? "🃏"}</Text>
                <Text style={styles.title}>{cardType?.label ?? "Joker"}</Text>
                <Text style={styles.description}>
                    {cardType?.description ??
                        "Permet de cocher une case sans y associer de livre"}
                </Text>
                <Text style={styles.count}>
                    {count > 0 ? `Il t'en reste ${count}` : "Tu n'en as plus"}
                </Text>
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
    icon: {
        fontSize: 40,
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
        letterSpacing: 0.3,
        textTransform: "uppercase",
    },
});
