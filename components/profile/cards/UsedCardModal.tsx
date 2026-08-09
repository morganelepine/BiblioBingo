import { StyleSheet, Text, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { describeGrantReason } from "../../../lib/cardGrantReason";
import { UserCard } from "../../../types";
import { CardIcon } from "../../ui/CardIcon";
import { CenteredModal } from "../../ui/CenteredModal";

type Props = {
    card: UserCard | null;
    onClose: () => void;
};

function formatUsedDate(dateStr?: string): string | undefined {
    if (!dateStr) return undefined;
    return new Date(dateStr).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
}

/** Read-only "what did I do with this card?" popup for an already-used card
 * in the profile's Cards tab, tapped from CardTypeSection. What it shows
 * depends on the card type, since a Joker and a Reco leave a different kind
 * of trace (see the user_cards used_on_theme_id / used_on_user_bingo_cell_id
 * columns) — both read live rather than from a snapshot. */
export function UsedCardModal({ card, onClose }: Readonly<Props>) {
    const usedDate = formatUsedDate(card?.used_at);
    const isReco = card?.card_type.code === "reco";

    return (
        <CenteredModal visible={card !== null} onClose={onClose}>
            <View style={styles.card}>
                {card && <CardIcon cardType={card.card_type} size={72} />}

                {isReco && card?.used_on_theme ? (
                    <>
                        <Text style={styles.theme}>
                            Carte utilisée pour avoir une reco sur le thème "
                            {card.used_on_theme.label}"
                        </Text>
                        <View style={styles.recommendedBook}>
                            <Text style={styles.book}>
                                {card.used_on_theme.recommended_book_title}
                            </Text>
                            {card.used_on_theme.recommended_book_author ? (
                                <Text style={styles.author}>
                                    de{" "}
                                    {card.used_on_theme.recommended_book_author}
                                </Text>
                            ) : null}
                        </View>
                    </>
                ) : null}

                {!isReco && card?.used_on_cell ? (
                    <>
                        <Text style={styles.theme}>
                            Carte utilisée dans la grille "
                            {card.used_on_cell.bingo_title}" sur la case :
                        </Text>
                        <Text style={styles.book}>
                            {card.used_on_cell.theme_label ?? "Case"}
                        </Text>
                    </>
                ) : null}

                {!isReco && !card?.used_on_cell ? (
                    <Text style={styles.author}>
                        Joker utilisé sur une case que tu as finalement
                        supprimée dans ta grille.
                    </Text>
                ) : null}

                <View style={styles.infoContainer}>
                    {usedDate ? (
                        <Text style={styles.date}>
                            Utilisation : {usedDate}
                        </Text>
                    ) : null}
                    <Text style={styles.date}>
                        Obtention : {describeGrantReason(card?.granted_reason)}
                    </Text>
                </View>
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
    recommendedBook: {
        marginTop: Spacing.xs,
        alignItems: "center",
    },
    book: {
        textAlign: "center",
        fontSize: FontSize.body,
        fontWeight: FontWeight.medium,
        color: Colors.ink,
    },
    author: {
        fontSize: FontSize.bodySm,
        color: Colors.inkSecondary,
        textAlign: "center",
    },
    date: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkFaint,
    },
    infoContainer: {
        marginTop: Spacing.xs,
        alignItems: "center",
    },
});
