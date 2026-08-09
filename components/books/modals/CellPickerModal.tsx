import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import {
    BorderRadius,
    CategoryBlock,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { useBingosQuery } from "../../../hooks/bingos/useBingos";
import { isBingoEligibleForBookDate } from "../../../lib/bingo";
import { isBingoExpired } from "../../../lib/date";
import { BingoCell } from "../../../types";
import { ModalSheet } from "../../ui/ModalSheet";

type Props = {
    visible: boolean;
    onClose: () => void;
    onSelectCell: (cell: BingoCell) => void;
    isBusy?: boolean;
    /** True when placing a joker rather than a book — swaps the wording accordingly. */
    isJoker?: boolean;
    /** The book's reading date, if already known — constant grids for a
     * different reading year are hidden from the picker when set. */
    bookReadAt?: string;
};

/** Grid → empty case picker shared by MoveBookModal and ApplyUserBookModal. */
export function CellPickerModal({
    visible,
    onClose,
    onSelectCell,
    isBusy = false,
    isJoker = false,
    bookReadAt,
}: Readonly<Props>) {
    const { data: allBingos } = useBingosQuery();
    const bingos = allBingos
        ?.filter((b) => !isBingoExpired(b.valid_until))
        .filter((b) => isBingoEligibleForBookDate(b, bookReadAt));
    const [selectedBingoId, setSelectedBingoId] = useState<string | null>(null);
    const itemLabel = isJoker ? "joker" : "livre";

    useEffect(() => {
        if (!visible) setSelectedBingoId(null);
    }, [visible]);

    const selectedBingo = bingos?.find((b) => b.id === selectedBingoId);
    const availableCells = (selectedBingo?.cells ?? []).filter(
        (cell) => !cell.completed,
    );

    const noBingosAvailable = !selectedBingo && bingos?.length === 0;

    return (
        <ModalSheet visible={visible} onClose={onClose}>
            {!noBingosAvailable ? (
                <View style={styles.header}>
                    <Text style={styles.heading}>
                        {selectedBingo
                            ? selectedBingo.title
                            : "Choisir une grille"}
                    </Text>
                    <Text style={styles.subheading}>
                        {selectedBingo
                            ? `Dans quelle case veux-tu placer ce\u00A0${itemLabel}\u00A0?`
                            : `Dans quelle grille veux-tu placer ce\u00A0${itemLabel}\u00A0?`}
                    </Text>
                </View>
            ) : null}

            {selectedBingo ? (
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => setSelectedBingoId(null)}
                    accessibilityRole="button"
                    accessibilityLabel="Revenir au choix de la grille"
                >
                    <Ionicons
                        name="chevron-back"
                        size={14}
                        color={Colors.inkMuted}
                    />
                    <Text style={styles.backButtonText}>Choisir la grille</Text>
                </TouchableOpacity>
            ) : null}

            <ScrollView
                style={styles.list}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
            >
                {noBingosAvailable ? (
                    <Text style={styles.emptyText}>
                        Ce livre ne peut être placé dans aucune grille en cours
                        en raison de sa date de lecture antérieure.
                    </Text>
                ) : null}

                {!selectedBingo &&
                    (bingos ?? []).map((bingo) => (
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
                    ))}

                {selectedBingo && availableCells.length === 0 ? (
                    <Text style={styles.emptyText}>
                        Aucune case libre dans cette grille.
                    </Text>
                ) : null}

                {selectedBingo &&
                    availableCells.map((cell) => (
                        <TouchableOpacity
                            key={cell.id}
                            style={styles.row}
                            onPress={() => onSelectCell(cell)}
                            disabled={isBusy}
                            accessibilityRole="button"
                            accessibilityLabel={`Placer le ${itemLabel} sur la case ${
                                cell.themes?.label ?? ""
                            }`}
                            accessibilityState={{ disabled: isBusy }}
                        >
                            <View
                                style={[
                                    styles.dot,
                                    {
                                        backgroundColor: cell.themes?.category
                                            ? CategoryBlock[
                                                  cell.themes.category
                                              ]
                                            : Colors.hairline,
                                    },
                                ]}
                            />
                            <Text style={styles.rowTitle}>
                                {cell.themes?.label ?? "Case"}
                            </Text>
                        </TouchableOpacity>
                    ))}
            </ScrollView>

            {isBusy ? (
                <View style={styles.loaderOverlay}>
                    <ActivityIndicator color={Colors.primary} />
                </View>
            ) : null}
        </ModalSheet>
    );
}

const styles = StyleSheet.create({
    header: {
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.sm,
        gap: Spacing.sm,
    },
    heading: {
        fontSize: FontSize.headline,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        textAlign: "center",
    },
    subheading: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkFaint,
        letterSpacing: 0.3,
        textTransform: "uppercase",
        textAlign: "center",
    },
    backButton: {
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        marginLeft: Spacing.lg,
        marginBottom: Spacing.xs,
        gap: 3,
    },
    backButtonText: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkMuted,
        textTransform: "uppercase",
        letterSpacing: 0.4,
    },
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
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm + 2,
        gap: Spacing.sm,
    },
    rowTitle: {
        flex: 1,
        fontSize: FontSize.body,
        color: Colors.ink,
    },
    dot: {
        width: 10,
        height: 10,
        borderRadius: 5,
    },
    emptyText: {
        fontFamily: FontFamily.mono,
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
