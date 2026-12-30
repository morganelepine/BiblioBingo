import { StyleSheet, View } from "react-native";
import { Text } from "../../ui/Text";
import {
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { describeGrantReason } from "../../../lib/cardGrantReason";
import { UserCard } from "../../../types";
import { CardIcon } from "../../ui/CardIcon";
import { CenteredModal } from "../../ui/CenteredModal";
import { paperStyles } from "../../ui/paperStyles";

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

export function UsedCardModal({ card, onClose }: Readonly<Props>) {
    const usedDate = formatUsedDate(card?.used_at);
    const isReco = card?.card_type.code === "reco";
    const isGrid = card?.card_type.code === "grid";
    const isJoker = card?.card_type.code === "joker";
    const isLate = card?.card_type.code === "late";
    const isFlashback = card?.card_type.code === "flashback";
    const isSwap = card?.card_type.code === "swap";

    return (
        <CenteredModal visible={card !== null} onClose={onClose}>
            <View style={paperStyles.modal}>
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

                {isGrid && card?.used_on_grid ? (
                    <Text style={styles.theme}>
                        Carte utilisée pour débloquer la grille "
                        {card.used_on_grid.title}" en avant-première
                    </Text>
                ) : null}

                {isLate && card?.used_on_grid ? (
                    <Text style={styles.theme}>
                        Carte utilisée pour rouvrir la grille "
                        {card.used_on_grid.title}" pendant 1 mois
                    </Text>
                ) : null}

                {isSwap && card?.used_on_theme ? (
                    <>
                        <Text style={styles.theme}>
                            {card.used_on_grid
                                ? `Carte utilisée dans la grille "${card.used_on_grid.title}" pour piocher le thème :`
                                : "Carte utilisée pour piocher le thème :"}
                        </Text>
                        <Text style={styles.book}>
                            {card.used_on_theme.label}
                        </Text>
                    </>
                ) : null}

                {isFlashback && card?.used_on_cell ? (
                    <>
                        <Text style={styles.theme}>
                            Carte utilisée pour placer un livre lu hors des
                            dates de la grille "{card.used_on_cell.bingo_title}"
                            sur la case :
                        </Text>
                        <Text style={styles.book}>
                            {card.used_on_cell.theme_label ?? "Case"}
                        </Text>
                    </>
                ) : null}

                {isJoker && card?.used_on_cell ? (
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

                {isJoker && !card?.used_on_cell ? (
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
    theme: {
        fontSize: FontSize.caption,
        color: Colors.inkMuted,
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
        fontSize: FontSize.caption,
        color: Colors.inkFaint,
        textAlign: "center",
    },
    infoContainer: {
        marginTop: Spacing.xs,
        alignItems: "center",
    },
});
