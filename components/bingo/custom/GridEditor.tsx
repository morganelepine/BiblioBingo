import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    View,
} from "react-native";
import { Spacing } from "../../../constants/theme";
import { alertTooManyCustomGrids } from "../../../hooks/bingos/useConfirmArchiveGrid";
import {
    useCreateCustomBingo,
    usePickableThemes,
    useUpdateCustomBingo,
} from "../../../hooks/bingos/useCustomGrids";
import { useGridDraft } from "../../../hooks/bingos/useGridDraft";
import { useConfirmLeave } from "../../../hooks/useConfirmLeave";
import { ApiError } from "../../../lib/api";
import { AppAlert } from "../../../lib/appAlert";
import { isBingoExpired, toLocalDateString } from "../../../lib/date";
import { reportError } from "../../../lib/reportError";
import { Bingo, BingoCell } from "../../../types";
import { formStyles } from "../../ui/formStyles";
import { Screen } from "../../ui/Screen";
import { SubmitButton } from "../../ui/SubmitButton";
import { TapeButton } from "../../ui/TapeButton";
import { Text } from "../../ui/Text";
import { BingoGrid } from "../detail/BingoGrid";
import { GridSettings } from "./GridSettings";
import { ThemePickerModal } from "./ThemePickerModal";

type Props = {
    /** The custom grid to edit; a new one otherwise. */
    bingo?: Bingo;
};

/** The grid as it will look: a tap on an empty cell picks its theme. */
export function GridEditor({ bingo }: Readonly<Props>) {
    const router = useRouter();
    const draft = useGridDraft(bingo);
    const themes = usePickableThemes();
    const createBingo = useCreateCustomBingo();
    const updateBingo = useUpdateCustomBingo();
    const [endDate, setEndDate] = useState<Date | null>(null);
    const [pickedCell, setPickedCell] = useState<BingoCell | null>(null);
    const [formError, setFormError] = useState<string>();

    const isSaving = createBingo.isPending || updateBingo.isPending;
    const leaveSaved = useConfirmLeave({
        hasChanges:
            draft.title.trim() !== (bingo?.title ?? "") ||
            draft.changedCells.length > 0 ||
            !!endDate,
        isSaving,
    });

    const isExpired = isBingoExpired(bingo?.valid_until);

    const handleCellPress = useCallback(
        (cell: BingoCell) => {
            if (isExpired || cell.completed) {
                AppAlert.alert(
                    isExpired ? "Grille expirée" : "Case déjà complétée",
                    isExpired
                        ? "Cette grille est terminée, tu peux seulement changer son titre."
                        : "Pour changer son thème, retire d'abord ce qu'elle contient.",
                );
                return;
            }
            setPickedCell(cell);
        },
        [isExpired],
    );

    async function create(title: string) {
        const { id } = await createBingo.mutateAsync({
            title,
            theme_ids: draft.cells.map((cell) => cell.theme_id),
            valid_until: endDate && toLocalDateString(endDate),
        });
        leaveSaved(() => router.replace(`/bingo/${id}`));
    }

    async function update(saved: Bingo, title: string) {
        if (title !== saved.title || draft.changedCells.length) {
            await updateBingo.mutateAsync({
                bingoId: saved.id,
                title,
                themes: draft.changedCells.map(({ position, theme_id }) => ({
                    position,
                    theme_id,
                })),
            });
        }
        leaveSaved(() => router.back());
    }

    async function handleSubmit() {
        const title = draft.title.trim();
        if (!title) {
            setFormError("Donne un titre à ta grille");
            return;
        }
        if (draft.missing) {
            const plural = draft.missing > 1 ? "s" : "";
            setFormError(
                `Il reste ${draft.missing} case${plural} sans thème`,
            );
            return;
        }
        setFormError(undefined);
        try {
            await (bingo ? update(bingo, title) : create(title));
        } catch (error) {
            if (!bingo && error instanceof ApiError && error.status === 409) {
                alertTooManyCustomGrids();
                return;
            }
            reportError("Error saving custom bingo:", error);
            AppAlert.alert("Erreur", "Impossible d'enregistrer ta grille.");
        }
    }

    return (
        <Screen edges={["bottom"]}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                >
                    <GridSettings
                        draft={draft}
                        isNew={!bingo}
                        endDate={endDate}
                        onChangeEndDate={setEndDate}
                    />

                    {draft.missing > 0 && (
                        <TapeButton
                            label="Compléter au hasard"
                            accessibilityLabel="Compléter les cases vides avec des thèmes au hasard"
                            icon="shuffle-outline"
                            compact
                            pending={themes.isLoading}
                            onPress={() =>
                                themes.data
                                    ? draft.fillRandomly(themes.data)
                                    : void themes.refetch()
                            }
                        />
                    )}

                    <BingoGrid
                        bingo={{
                            id: bingo?.id ?? "draft",
                            grid_size: draft.size,
                            cells: draft.cells,
                        }}
                        onCellPress={handleCellPress}
                    />

                    <View style={styles.submit}>
                        {formError && (
                            <Text
                                style={formStyles.formError}
                                accessibilityRole="alert"
                                accessibilityLiveRegion="polite"
                            >
                                {formError}
                            </Text>
                        )}
                        <SubmitButton
                            label={bingo ? "Enregistrer" : "Créer ma grille"}
                            accessibilityLabel={
                                bingo
                                    ? "Enregistrer les changements"
                                    : "Créer ma grille"
                            }
                            onPress={handleSubmit}
                            pending={isSaving}
                        />
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            <ThemePickerModal
                cell={pickedCell}
                usedThemeIds={draft.cells.map((cell) => cell.theme_id)}
                onClose={() => setPickedCell(null)}
                onPick={(cell, theme) => {
                    draft.setTheme(cell.position, theme);
                    setFormError(undefined);
                    setPickedCell(null);
                }}
            />
        </Screen>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1 },
    scroll: { gap: Spacing.lg, paddingBottom: Spacing.xl },
    submit: { paddingHorizontal: Spacing.lg },
});
