import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    View,
} from "react-native";
import { BingoDetailHero } from "../../components/bingo/detail/BingoDetailHero";
import { BingoGrid } from "../../components/bingo/detail/BingoGrid";
import { CellDetailModal } from "../../components/bingo/detail/CellDetailModal";
import { GridBanner } from "../../components/bingo/detail/GridBanner";
import { GridHeaderActions } from "../../components/bingo/detail/GridHeaderActions";
import { LogCellModal } from "../../components/bingo/detail/LogCellModal";
import { ReopenBanner } from "../../components/bingo/detail/ReopenBanner";
import { MoveBookModal } from "../../components/books/modals/MoveBookModal";
import { AuthPromptModal } from "../../components/ui/AuthPromptModal";
import { ErrorBoundary } from "../../components/ui/ErrorBoundary";
import { Text } from "../../components/ui/Text";
import { Screen } from "../../components/ui/Screen";
import {
    assignBlockColorsByOrder,
    Colors,
    FontSize,
    Spacing,
} from "../../constants/theme";
import {
    useBingosQuery,
    useFriendBingosQuery,
    useRemoveBingo,
} from "../../hooks/bingos/useBingos";
import { useConfirmArchiveGrid } from "../../hooks/bingos/useConfirmArchiveGrid";
import { useConfirmDeleteCell } from "../../hooks/bingos/useConfirmDeleteCell";
import { useGuestBingoTemplate } from "../../hooks/bingos/useGuestBingo";
import {
    useAvailableLateCardCount,
    useConfirmUseLateCard,
} from "../../hooks/profile/useCards";
import { useAuth } from "../../hooks/useAuth";
import { AppAlert } from "../../lib/appAlert";
import { isBingoArchived, isBingoReopenable } from "../../lib/bingo";
import { isBingoExpired, isPastDate } from "../../lib/date";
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

    const confirmDeleteCell = useConfirmDeleteCell();
    const removeBingo = useRemoveBingo();
    const archiving = useConfirmArchiveGrid();
    const { confirmArchive } = archiving;

    const [modalState, setModalState] = useState<CellModalState>(null);
    const [showAuthPrompt, setShowAuthPrompt] = useState(false);

    const bingo = bingos?.find((b) => b.id === id);
    // Same creation-order coloring as the home/friend grid list (see
    // assignBlockColorsByOrder), so a grid's detail page matches its card.
    const nonConstantBingos = bingos?.filter((b) => b.kind !== "constant");
    const accentByBingoId = assignBlockColorsByOrder(
        (nonConstantBingos ?? []).map((b) => b.id),
    );
    const accent =
        bingo?.kind === "constant"
            ? Colors.blockNavy
            : (accentByBingoId.get(id) ?? Colors.blockPeriwinkle);

    const isCustom = bingo?.kind === "custom";

    const handleRemoveBingo = useCallback(() => {
        const consequence = isCustom
            ? "Ta grille sera définitivement supprimée."
            : "Cette grille sera supprimée mais tu pourras la rajouter plus tard.";
        AppAlert.alert(
            "Retirer la grille",
            `${consequence} Les livres déjà casés seront déplacés dans l'onglet "Lus" de ta bibliothèque.`,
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
    }, [id, isCustom, removeBingo.mutateAsync, router]);

    useEffect(() => {
        if (!bingo) return;
        navigation.setOptions({
            title: bingo.title,
            headerRight:
                !readOnly && !isGuest && bingo.kind !== "constant"
                    ? () => (
                          <GridHeaderActions
                              onEdit={
                                  bingo.kind === "custom"
                                      ? () =>
                                            router.push(
                                                `/grid-editor?id=${bingo.id}`,
                                            )
                                      : undefined
                              }
                              onArchive={
                                  bingo.kind === "custom" &&
                                  !isBingoExpired(bingo.valid_until)
                                      ? () => confirmArchive(bingo)
                                      : undefined
                              }
                              onRemove={handleRemoveBingo}
                          />
                      )
                    : undefined,
        });
    }, [
        bingo,
        navigation,
        router,
        confirmArchive,
        handleRemoveBingo,
        readOnly,
        isGuest,
    ]);

    const isExpired = bingo?.valid_until
        ? isPastDate(bingo.valid_until)
        : false;

    const lateCard = useConfirmUseLateCard();
    const lateCardCount = useAvailableLateCardCount();
    const canReopen =
        !!bingo &&
        !readOnly &&
        !isGuest &&
        lateCardCount > 0 &&
        isBingoReopenable(bingo);
    // Undefined otherwise, so the cells keep a stable onPress on other grids.
    const reopen = canReopen ? () => lateCard.confirm(bingo) : undefined;

    const unarchive =
        bingo && !readOnly && isBingoArchived(bingo)
            ? () => archiving.confirmReopen(bingo)
            : undefined;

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
            const openAgain = reopen ?? unarchive;
            if (openAgain) {
                openAgain();
                return;
            }
            if (isExpired) {
                AppAlert.alert(
                    "Grille expirée",
                    "Cette grille est terminée, tu ne peux plus y ajouter de livres.",
                );
                return;
            }
            setModalState({ mode: "log", cell });
        },
        [isGuest, isExpired, readOnly, reopen, unarchive],
    );

    function handleMoveCell() {
        if (modalState?.mode !== "view") return;
        setModalState({ mode: "move", cell: modalState.cell });
    }

    function handleDeleteCell() {
        if (modalState?.mode !== "view") return;
        confirmDeleteCell(modalState.cell, closeModal);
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
    const banner = reopen ? (
        <ReopenBanner onPress={reopen} isPending={lateCard.isPending} />
    ) : unarchive ? (
        <GridBanner
            title="Grille archivée"
            description="Rouvre-la pour y ajouter des livres"
            action="Rouvrir"
            accessibilityLabel="Rouvrir cette grille archivée"
            onPress={unarchive}
            isPending={archiving.isPending}
        />
    ) : null;

    return (
        <Screen edges={["bottom"]}>
            <ErrorBoundary message="Impossible d'afficher cette grille">
                {isCompact ? (
                    <View style={styles.compact}>
                        <BingoDetailHero
                            gridSize={bingo.grid_size}
                            completed={completed}
                            accent={accent}
                            readOnly={readOnly || isGuest}
                        />
                        {banner}
                        <BingoGrid
                            bingo={bingo}
                            onCellPress={handleCellPress}
                            expand
                        />
                    </View>
                ) : (
                    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
                        <BingoDetailHero
                            gridSize={bingo.grid_size}
                            completed={completed}
                            accent={accent}
                            readOnly={readOnly || isGuest}
                        />
                        {banner}
                        <BingoGrid
                            bingo={bingo}
                            onCellPress={handleCellPress}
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
        </Screen>
    );
}

const styles = StyleSheet.create({
    scroll: { paddingBottom: Spacing.md },
    compact: { flex: 1, paddingBottom: Spacing.md },
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    errorText: {
        fontSize: FontSize.bodySm,
        color: Colors.semanticError,
        textAlign: "center",
    },
});
