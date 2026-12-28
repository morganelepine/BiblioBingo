import { useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { useUserBooksQuery } from "../../../hooks/books/useUserBooks";
import {
    useAvailableFlashbackCardCount,
    useAvailableRecoCardCount,
    useConfirmUseFlashbackCard,
    useConfirmUseRecoCard,
    useRevealedReco,
} from "../../../hooks/profile/useCards";
import { isFlashbackTarget } from "../../../lib/bingo";
import { Bingo, BingoCell } from "../../../types";
import { FlashbackBookSheet } from "../../profile/cards/FlashbackBookSheet";
import { PlayingCard } from "../../ui/PlayingCard";
import { Text } from "../../ui/Text";
import { RevealedReco } from "./RevealedReco";

type Props = {
    cell: BingoCell;
    bingo: Pick<Bingo, "valid_from" | "valid_until" | "created_at" | "cells">;
    /** Once a card has filled the cell. */
    onFilled: () => void;
};

/** The cards that can help with an empty cell; nothing when none can. */
export function CellCardIdeas({ cell, bingo, onFilled }: Readonly<Props>) {
    const { data: userBooks } = useUserBooksQuery();
    const recoCount = useAvailableRecoCardCount();
    const flashbackCount = useAvailableFlashbackCardCount();
    const revealed = useRevealedReco(cell.theme_id);
    const recoCard = useConfirmUseRecoCard();
    const flashbackCard = useConfirmUseFlashbackCard();
    const [showBooks, setShowBooks] = useState(false);

    const reco = recoCard.reco ?? revealed;
    const flashbackBooks = (userBooks ?? []).filter(
        (book) =>
            book.status === "read" && isFlashbackTarget(bingo, book.read_at),
    );

    const canPlayReco =
        !reco && recoCount > 0 && !!cell.theme?.recommended_book_title;
    const canPlayFlashback = flashbackCount > 0 && flashbackBooks.length > 0;
    const canPlay = canPlayReco || canPlayFlashback;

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
                    <Text style={styles.title} accessibilityRole="header">
                        {reco ? "Ou joue une carte" : "En panne d'idée\u00A0?"}
                    </Text>
                    <View style={styles.row}>
                        {canPlayReco && (
                            <CardIdea
                                code="reco"
                                icon="💡"
                                name="Jouer une carte Reco"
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
                    </View>
                </>
            )}

            <FlashbackBookSheet
                visible={showBooks}
                onClose={() => setShowBooks(false)}
                onBack={() => setShowBooks(false)}
                books={flashbackBooks}
                onSelectBook={(book) =>
                    flashbackCard.confirm(book, cell, () => {
                        setShowBooks(false);
                        onFilled();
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
            style={styles.idea}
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
    title: {
        fontSize: FontSize.bodySm,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
        textAlign: "center",
    },
    row: { flexDirection: "row", gap: Spacing.sm },
    idea: {
        flex: 1,
        alignItems: "center",
        gap: Spacing.xxs,
        backgroundColor: Colors.surfaceSoft,
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.md,
        paddingVertical: Spacing.md,
        paddingHorizontal: Spacing.xs,
    },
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
