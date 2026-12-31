import { useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import {
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { useThemeBooks } from "../../../hooks/books/useBookCatalogue";
import { useUserBooksQuery } from "../../../hooks/books/useUserBooks";
import {
    useAvailableFlashbackCardCount,
    useAvailableRecoCardCount,
    useAvailableSwapCardCount,
    useConfirmUseFlashbackCard,
    useConfirmUseRecoCard,
    useRevealedReco,
} from "../../../hooks/profile/useCards";
import { useSwapDraw } from "../../../hooks/profile/useSwapDraw";
import { isFlashbackTarget, isSwappable } from "../../../lib/bingo";
import { Bingo, BingoCell } from "../../../types";
import { FlashbackBookSheet } from "../../profile/cards/FlashbackBookSheet";
import { SwapDrawModal } from "../../profile/cards/SwapDrawModal";
import { PlayingCard } from "../../ui/PlayingCard";
import { Text } from "../../ui/Text";
import { ideaStyles } from "./ideaStyles";
import { RevealedReco } from "./RevealedReco";

type Props = {
    cell: BingoCell;
    bingo: Pick<
        Bingo,
        | "valid_from"
        | "valid_until"
        | "created_at"
        | "cells"
        | "grid_size"
        | "kind"
    >;
    /** Once a card has filled the cell or changed its theme. */
    onPlayed: () => void;
};

/** The cards that can help with an empty cell; nothing when none can. */
export function CellCardIdeas({ cell, bingo, onPlayed }: Readonly<Props>) {
    const { data: userBooks } = useUserBooksQuery();
    const themeBooks = useThemeBooks(cell.theme_id);
    const recoCount = useAvailableRecoCardCount();
    const flashbackCount = useAvailableFlashbackCardCount();
    const revealed = useRevealedReco(cell.theme_id);
    const recoCard = useConfirmUseRecoCard();
    const flashbackCard = useConfirmUseFlashbackCard();
    const swapCount = useAvailableSwapCardCount();
    const swapDraw = useSwapDraw({ onKept: onPlayed });
    const [showBooks, setShowBooks] = useState(false);

    const reco = recoCard.reco ?? revealed;
    const flashbackBooks = (userBooks ?? []).filter(
        (book) =>
            book.status === "read" && isFlashbackTarget(bingo, book.read_at),
    );

    // Other readers' books already give ideas: the card is worth spending only
    // while nobody has read anything for this theme.
    const lacksIdeas = !themeBooks.isPending && !themeBooks.data?.some((book) => book.is_read);
    const canPlayReco =
        lacksIdeas &&
        !reco &&
        recoCount > 0 &&
        !!cell.theme?.recommended_book_title;
    const canPlayFlashback = flashbackCount > 0 && flashbackBooks.length > 0;
    const canPlaySwap = swapCount > 0 && isSwappable(bingo);
    const canPlay = canPlayReco || canPlayFlashback || canPlaySwap;

    if (!canPlay && !reco?.recommended_book_title) return null;

    return (
        <View style={styles.ideas}>
            {reco?.recommended_book_title && (
                <RevealedReco
                    title={reco.recommended_book_title}
                    author={reco.recommended_book_author}
                />
            )}

            {canPlay && (
                <>
                    <Text style={ideaStyles.title} accessibilityRole="header">
                        {reco ? "Ou joue une carte" : "En panne d'idée\u00A0?"}
                    </Text>
                    <View style={styles.row}>
                        {canPlayReco && (
                            <CardIdea
                                code="reco"
                                icon="💡"
                                name="Jouer une carte Coup de pouce"
                                description="On te souffle un livre pour ce thème"
                                lean={-4}
                                disabled={recoCard.isPending}
                                onPress={() => recoCard.confirm(cell)}
                            />
                        )}
                        {canPlayFlashback && (
                            <CardIdea
                                code="flashback"
                                icon="⏪"
                                name="Jouer une carte Flashback"
                                description="Case un livre lu hors des dates"
                                lean={4}
                                disabled={flashbackCard.isPending}
                                onPress={() => setShowBooks(true)}
                            />
                        )}
                        {canPlaySwap && (
                            <CardIdea
                                code="swap"
                                icon="🔄"
                                name="Jouer une carte Bonne pioche"
                                description="Change le thème de la case"
                                lean={-4}
                                disabled={swapDraw.isDrawing}
                                onPress={() => swapDraw.start(cell)}
                            />
                        )}
                    </View>
                </>
            )}

            <SwapDrawModal {...swapDraw.sheet} />
            <FlashbackBookSheet
                visible={showBooks}
                onClose={() => setShowBooks(false)}
                onBack={() => setShowBooks(false)}
                books={flashbackBooks}
                onSelectBook={(book) =>
                    flashbackCard.confirm(book, cell, () => {
                        setShowBooks(false);
                        onPlayed();
                    })
                }
            />
        </View>
    );
}

type CardIdeaProps = {
    code: string;
    icon: string;
    name: string;
    description: string;
    lean: number;
    disabled: boolean;
    onPress: () => void;
};

function CardIdea({
    code,
    icon,
    name,
    description,
    lean,
    disabled,
    onPress,
}: Readonly<CardIdeaProps>) {
    return (
        <TouchableOpacity
            style={[ideaStyles.tile, styles.idea]}
            onPress={onPress}
            disabled={disabled}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={`${name}\u00A0: ${description}`}
            accessibilityState={{ disabled, busy: disabled }}
        >
            <View style={{ transform: [{ rotate: `${lean}deg` }] }}>
                <PlayingCard cardType={{ code, icon }} width={72} />
            </View>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.description}>{description}</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    ideas: { gap: Spacing.sm, marginVertical: Spacing.md },
    row: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
    idea: { flex: 1, minWidth: 96 },
    name: {
        marginTop: Spacing.xs,
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        textAlign: "center",
    },
    description: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkSubtle,
        textAlign: "center",
    },
});
