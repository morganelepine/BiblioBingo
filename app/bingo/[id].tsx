import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BingoDetailHero } from "../../components/bingo/detail/BingoDetailHero";
import { BingoGrid } from "../../components/bingo/detail/BingoGrid";
import { CellDetailModal } from "../../components/bingo/detail/CellDetailModal";
import { LogCellModal } from "../../components/bingo/detail/LogCellModal";
import { MoveBookModal } from "../../components/books/modals/MoveBookModal";
import { AuthPromptModal } from "../../components/ui/AuthPromptModal";
import { ErrorBoundary } from "../../components/ui/ErrorBoundary";
import {
    assignBlockColorsByOrder,
    Colors,
    FontFamily,
    FontSize,
    Spacing,
    pickBlockColor,
} from "../../constants/theme";
import {
    useBingosQuery,
    useDeleteCell,
    useFriendBingosQuery,
    useRemoveBingo,
} from "../../hooks/bingos/useBingos";
import { useGuestBingoTemplate } from "../../hooks/bingos/useGuestBingo";
import { useProfileQuery } from "../../hooks/profile/useProfile";
import { useAddUserBook } from "../../hooks/books/useUserBooks";
import { useAuth } from "../../hooks/useAuth";
import { AppAlert } from "../../lib/appAlert";
import { isPastDate } from "../../lib/date";
import { reportError } from "../../lib/reportError";
import { BingoCell } from "../../types";

type CellModalState =
    | { mode: "log"; cell: BingoCell }
    | { mode: "view"; cell: BingoCell }
    | { mode: "move"; cell: BingoCell }
    | null;

export default function BingoDetailScreen() {
    const { id, friendId } = useLocalSearchParams<{
        id: string;
        friendId?: string;
    }>();
    const { session } = useAuth();
    const isGuest = !session;
    const readOnly = !!friendId;
    const navigation = useNavigation();
    const router = useRouter();

    const { data: ownBingos, isLoading: isOwnLoading } = useBingosQuery();
    const { data: friendBingos, isLoading: isFriendLoading } =
        useFriendBingosQuery(friendId);
    const { data: profile } = useProfileQuery();
    const { data: guestBingo, isLoading: isGuestLoading } =
        useGuestBingoTemplate();

    let bingos;
    if (isGuest) {
        bingos = guestBingo ? [guestBingo] : [];
    } else if (readOnly) {
        bingos = friendBingos;
    } else {
        bingos = ownBingos;
    }

    const isLoading = isGuest
        ? isGuestLoading
        : readOnly
          ? isFriendLoading
          : isOwnLoading;

    const deleteCell = useDeleteCell();
    const addUserBook = useAddUserBook();
    const removeBingo = useRemoveBingo();

    const [modalState, setModalState] = useState<CellModalState>(null);
    const [showAuthPrompt, setShowAuthPrompt] = useState(false);

    const bingo = bingos?.find((b) => b.id === id);
    // Same creation-order coloring as the home/friend grid list (see
    // assignBlockColorsByOrder), so a grid's detail page matches its card.
    const nonConstantBingos = bingos?.filter((b) => b.kind !== "constant");
    const accentByBingoId = assignBlockColorsByOrder(
        (nonConstantBingos ?? []).map((b) => b.id),
    );
    const accent = bingo
        ? bingo?.kind === "constant"
            ? pickBlockColor(bingo.id)
            : (accentByBingoId.get(bingo.id) ?? Colors.blockMauve)
        : Colors.blockMauve;

    const handleRemoveBingo = useCallback(() => {
        AppAlert.alert(
            "Retirer la grille",
            'Cette grille sera supprimée mais tu pourras la rajouter plus tard. Les livres déjà casés seront déplacés dans l\'onglet "À caser" de ta bibliothèque.',
            [
                {
                    text: "Retirer",
                    onPress: async () => {
                        try {
                            await removeBingo.mutateAsync({ bingoId: id });
                            router.back();
                        } catch (error) {
                            reportError("Error removing bingo:", error);
                            AppAlert.alert(
                                "Erreur",
                                "Impossible de retirer la grille.",
                            );
                        }
                    },
                },
                { text: "Annuler", style: "cancel" },
            ],
        );
    }, [id, removeBingo.mutateAsync, router]);

    useEffect(() => {
        if (!bingo) return;
        navigation.setOptions({
            title: bingo.title,
            headerRight:
                !readOnly && !isGuest && bingo.kind === "thematic"
                    ? () => (
                          <TouchableOpacity
                              onPress={handleRemoveBingo}
                              accessibilityRole="button"
                              accessibilityLabel="Retirer cette grille"
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                              style={styles.headerTrash}
                          >
                              <Ionicons
                                  name="trash-outline"
                                  size={20}
                                  color={Colors.ink}
                              />
                          </TouchableOpacity>
                      )
                    : undefined,
        });
    }, [bingo, navigation, handleRemoveBingo, readOnly, isGuest]);

    const isExpired = bingo?.valid_until
        ? isPastDate(bingo.valid_until)
        : false;

    const handleCellPress = useCallback(
        (cell: BingoCell) => {
            if (isGuest) {
                setShowAuthPrompt(true);
                return;
            }
            if (cell.completed) {
                setModalState({ mode: "view", cell });
                return;
            }
            if (readOnly) return;
            if (isExpired) {
                AppAlert.alert(
                    "Grille expirée",
                    "Cette grille est terminée, tu ne peux plus y ajouter de livres.",
                );
                return;
            }
            setModalState({ mode: "log", cell });
        },
        [isGuest, isExpired, readOnly],
    );

    function handleMoveCell() {
        if (modalState?.mode !== "view") return;
        setModalState({ mode: "move", cell: modalState.cell });
    }

    function handleDeleteCell() {
        if (modalState?.mode !== "view") return;
        const cell = modalState.cell;
        // Joker completions have no book attached — nothing to preserve.
        const hasBook = !!cell.book_title;
        Alert.alert(
            "Supprimer l'entrée",
            hasBook
                ? 'La case sera décochée et le livre déplacé dans l\'onglet "À caser" de ta bibli'
                : "La case sera décochée et le joker perdu",
            [
                {
                    text: "Supprimer",
                    onPress: async () => {
                        try {
                            if (hasBook) {
                                // Preserve the book as an unfiled "read" entry rather than losing it
                                // so that the user can re-apply it to another cell later.
                                await addUserBook.mutateAsync({
                                    status: "read",
                                    book_title: cell.book_title as string,
                                    book_author: cell.book_author,
                                    cover_url: cell.cover_url,
                                    book_rating: cell.book_rating,
                                    book_note: cell.book_note,
                                    read_at: cell.read_at,
                                });
                            }
                            await deleteCell.mutateAsync({ cell });
                            closeModal();
                        } catch (error) {
                            reportError("Error deleting cell entry:", error);
                            Alert.alert(
                                "Erreur",
                                "Impossible de supprimer l'entrée.",
                            );
                        }
                    },
                },
                { text: "Annuler", style: "cancel" },
            ],
        );
    }

    function closeModal() {
        setModalState(null);
    }

    if (isLoading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    if (!bingo) {
        return (
            <View style={styles.center}>
                <Text style={styles.errorText}>Bingo introuvable.</Text>
            </View>
        );
    }

    const completed = bingo.cells.filter((c) => c.completed).length;
    const isCompact = bingo.grid_size <= 12;

    return (
        <SafeAreaView style={styles.safe} edges={["bottom"]}>
            <ErrorBoundary message="Impossible d'afficher cette grille">
                {isCompact ? (
                    <View style={styles.compact}>
                        <BingoDetailHero
                            gridSize={bingo.grid_size}
                            completed={completed}
                            accent={accent}
                            readOnly={readOnly || isGuest}
                        />
                        <BingoGrid
                            bingo={bingo}
                            onCellPress={handleCellPress}
                            expand
                            showCovers={!!profile?.show_book_covers}
                            accent={accent}
                        />
                    </View>
                ) : (
                    <ScrollView contentContainerStyle={styles.scroll}>
                        <BingoDetailHero
                            gridSize={bingo.grid_size}
                            completed={completed}
                            accent={accent}
                            readOnly={readOnly || isGuest}
                        />
                        <BingoGrid
                            bingo={bingo}
                            onCellPress={handleCellPress}
                            showCovers={!!profile?.show_book_covers}
                            accent={accent}
                        />
                    </ScrollView>
                )}
            </ErrorBoundary>

            <LogCellModal
                cell={modalState?.mode === "log" ? modalState.cell : null}
                bingo={bingo}
                onClose={closeModal}
            />

            <CellDetailModal
                cell={modalState?.mode === "view" ? modalState.cell : null}
                onClose={closeModal}
                onMove={handleMoveCell}
                onDelete={handleDeleteCell}
                readOnly={readOnly}
            />

            <MoveBookModal
                sourceCell={
                    modalState?.mode === "move" ? modalState.cell : null
                }
                onClose={closeModal}
            />

            <AuthPromptModal
                visible={showAuthPrompt}
                onClose={() => setShowAuthPrompt(false)}
                message="Connecte-toi pour cocher cette case et suivre ta progression."
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.canvas },
    scroll: { paddingBottom: Spacing.md },
    compact: { flex: 1, paddingBottom: Spacing.md },
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    errorText: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodySm,
        color: Colors.semanticError,
        textAlign: "center",
    },
    headerTrash: { opacity: 0.45, paddingHorizontal: Spacing.xs },
});
