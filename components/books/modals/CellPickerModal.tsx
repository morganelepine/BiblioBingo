import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from "react-native";
import { Text } from "../../ui/Text";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { useBingosQuery } from "../../../hooks/bingos/useBingos";
import {
    getThemeColor,
    isBingoEligibleForBookDate,
    isFlashbackTarget,
} from "../../../lib/bingo";
import { isAlphabetGrid } from "../../../lib/alphabetGrid";
import { isBingoExpired } from "../../../lib/date";
import { BingoCell } from "../../../types";
import { templateListStyles } from "../../bingo/thematic/templateListStyles";
import { BackLink } from "../../ui/BackLink";
import { ModalSheet } from "../../ui/ModalSheet";

type Props = {
    visible: boolean;
    onClose: () => void;
    /** From the first step, goes back to the window that opened this one. */
    onBack?: () => void;
    onSelectCell: (cell: BingoCell) => void;
    isBusy?: boolean;
    /** True when placing a joker rather than a book — swaps the wording accordingly. */
    isJoker?: boolean;
    /** True when picking a case to reveal a theme's recommendation on
     * (PlayRecoModal) rather than placing anything — filters to cases with
     * no completion, no existing personal suggestion, and a theme that
     * actually has a recommendation set, so there's never a dead end. */
    isReco?: boolean;
    /** The book's reading date, if already known — constant grids for a
     * different reading year are hidden from the picker when set. */
    bookReadAt?: string;
    /** True when placing a book with a "flashback" card — lists only the
     * current grids whose dates DON'T cover `bookReadAt`, instead of those that do. */
    isFlashback?: boolean;
    /** True when picking a case whose theme a "swap" card will change
     * (PlaySwapModal) — hides the alphabet grid, whose letters are fixed. */
    isSwap?: boolean;
};

/** Grid → empty case picker shared by MoveBookModal, ApplyUserBookModal, PlayRecoModal, PlaySwapModal and PlayFlashbackCardModal. */
export function CellPickerModal({
    visible,
    onClose,
    onBack,
    onSelectCell,
    isBusy = false,
    isJoker = false,
    isReco = false,
    bookReadAt,
    isFlashback = false,
    isSwap = false,
}: Readonly<Props>) {
    const { data: allBingos } = useBingosQuery();
    const datedBingos = isFlashback
        ? allBingos?.filter((b) => isFlashbackTarget(b, bookReadAt))
        : allBingos
              ?.filter((b) => !isBingoExpired(b.valid_until))
              .filter((b) => isBingoEligibleForBookDate(b, bookReadAt));
    // A grid with no usable case would only be a dead-end extra tap
    const bingos = datedBingos?.filter(
        (b) =>
            !(isSwap && isAlphabetGrid(b)) &&
            b.cells.some((cell) => isCellAvailable(cell, isReco)),
    );
    const [selectedBingoId, setSelectedBingoId] = useState<string | null>(null);
    // Skips the grid-selection step entirely when there's only one to pick from
    const onlyBingoId = bingos?.length === 1 ? bingos[0].id : undefined;
    const itemLabel = isJoker ? "joker" : isReco ? "reco" : "livre";

    useEffect(() => {
        if (!visible) {
            setSelectedBingoId(null);
            return;
        }
        if (onlyBingoId) setSelectedBingoId(onlyBingoId);
    }, [visible, onlyBingoId]);

    const selectedBingo = bingos?.find((b) => b.id === selectedBingoId);
    const availableCells = (selectedBingo?.cells ?? []).filter((cell) =>
        isCellAvailable(cell, isReco),
    );

    const noBingosAvailable = !selectedBingo && bingos?.length === 0;
    const emptyMessage = getEmptyMessage(
        !!bookReadAt && datedBingos?.length === 0,
        isReco,
    );

    const subheadingText = getSubheadingText(
        selectedBingo,
        itemLabel,
        isReco,
        isSwap,
    );

    // Nothing to go back to when there's only one grid
    // The picker skipped straight to it,
    // so there's no grid list behind this screen.
    const canChangeBingo = !!selectedBingo && (bingos?.length ?? 0) > 1;

    return (
        <ModalSheet
            visible={visible}
            onClose={onClose}
            onBack={canChangeBingo ? undefined : onBack}
        >
            {renderHeader(noBingosAvailable, subheadingText)}
            {renderBackButton(canChangeBingo, setSelectedBingoId)}

            <ScrollView
                style={styles.list}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
            >
                {noBingosAvailable && (
                    <Text style={styles.emptyText}>{emptyMessage}</Text>
                )}
                {renderBingoList(selectedBingo, bingos, setSelectedBingoId)}
                {renderCellList(
                    selectedBingo,
                    availableCells,
                    itemLabel,
                    isReco,
                    isSwap,
                    isBusy,
                    onSelectCell,
                )}
            </ScrollView>

            {renderLoader(isBusy)}
        </ModalSheet>
    );
}

function isCellAvailable(cell: BingoCell, isReco: boolean): boolean {
    if (cell.completed) return false;
    if (isReco) {
        return (
            !cell.suggested_book_title && !!cell.theme?.recommended_book_title
        );
    }
    return true;
}

function getSubheadingText(
    selectedBingo: any,
    itemLabel: string,
    isReco: boolean,
    isSwap: boolean,
): string {
    if (isSwap) {
        return selectedBingo
            ? "Quel thème veux-tu changer\u00A0?"
            : "Dans quelle grille veux-tu changer un thème\u00A0?";
    }
    if (isReco) {
        return selectedBingo
            ? "Pour quel thème souhaites-tu une recommandation\u00A0?"
            : "Dans quelle grille veux-tu une recommandation\u00A0?";
    }
    return selectedBingo
        ? `Dans quelle case veux-tu placer ce\u00A0${itemLabel}\u00A0?`
        : `Dans quelle grille veux-tu placer ce\u00A0${itemLabel}\u00A0?`;
}

function renderHeader(noBingosAvailable: boolean, subheadingText: string) {
    if (noBingosAvailable) return null;
    return (
        <View style={templateListStyles.header}>
            <Text
                style={templateListStyles.subheading}
                accessibilityRole="header"
            >
                {subheadingText}
            </Text>
        </View>
    );
}

function renderBackButton(canChangeBingo: boolean, setSelectedBingoId: any) {
    if (!canChangeBingo) return null;
    return (
        <BackLink
            label="Choisir la grille"
            accessibilityLabel="Revenir au choix de la grille"
            onPress={() => setSelectedBingoId(null)}
        />
    );
}

function getEmptyMessage(excludedByDate: boolean, isReco: boolean): string {
    if (excludedByDate) {
        return "Ce livre ne peut être placé dans aucune grille en cours en raison de sa date de lecture antérieure.";
    }
    return isReco
        ? "Aucune case de tes grilles en cours ne propose de recommandation pour l'instant."
        : "Toutes tes grilles en cours sont complètes, il n'y a plus de case libre.";
}

function renderBingoList(
    selectedBingo: any,
    bingos: any,
    setSelectedBingoId: any,
) {
    if (selectedBingo) return null;
    return (bingos ?? []).map((bingo: any) => (
        <TouchableOpacity
            key={bingo.id}
            style={styles.row}
            onPress={() => setSelectedBingoId(bingo.id)}
            accessibilityRole="button"
            accessibilityLabel={`Choisir la grille ${bingo.title}`}
        >
            <Text style={styles.rowTitle}>{bingo.title}</Text>
            <Ionicons
                name="chevron-forward"
                size={16}
                color={Colors.inkFaint}
            />
        </TouchableOpacity>
    ));
}

function renderCellList(
    selectedBingo: any,
    availableCells: BingoCell[],
    itemLabel: string,
    isReco: boolean,
    isSwap: boolean,
    isBusy: boolean,
    onSelectCell: (cell: BingoCell) => void,
) {
    if (!selectedBingo) return null;
    return availableCells.map((cell) => (
        <TouchableOpacity
            key={cell.position}
            style={[styles.row, { backgroundColor: getThemeColor(cell.theme) }]}
            onPress={() => onSelectCell(cell)}
            disabled={isBusy}
            accessibilityRole="button"
            accessibilityLabel={getCellAccessibilityLabel(
                cell,
                itemLabel,
                isReco,
                isSwap,
            )}
            accessibilityState={{ disabled: isBusy }}
        >
            <Text style={styles.rowTitle}>{cell.theme?.label ?? "Case"}</Text>
        </TouchableOpacity>
    ));
}

function getCellAccessibilityLabel(
    cell: BingoCell,
    itemLabel: string,
    isReco: boolean,
    isSwap: boolean,
): string {
    const cellLabel = cell.theme?.label ?? "";
    if (isSwap) return `Changer le thème "${cellLabel}"`;
    if (isReco) {
        return `Obtenir une recommandation pour la case "${cellLabel}"`;
    }
    return `Placer le ${itemLabel} sur la case "${cellLabel}"`;
}

function renderLoader(isBusy: boolean) {
    if (!isBusy) return null;
    return (
        <View style={styles.loaderOverlay}>
            <ActivityIndicator color={Colors.primary} />
        </View>
    );
}

const styles = StyleSheet.create({
    list: {
        maxHeight: 420,
    },
    listContent: {
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.lg,
        gap: Spacing.xs,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: Colors.surfaceSoft,
        borderRadius: BorderRadius.sm,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm + 2,
        gap: Spacing.sm,
    },
    rowTitle: {
        flex: 1,
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
    },
    emptyText: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkFaint,
        textAlign: "center",
        paddingVertical: Spacing.lg,
        textTransform: "uppercase",
    },
    loaderOverlay: {
        paddingVertical: Spacing.md,
        alignItems: "center",
    },
});
