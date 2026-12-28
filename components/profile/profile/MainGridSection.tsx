import { useState } from "react";
import { Alert, View } from "react-native";
import { useRouter } from "expo-router";
import { GRID_LEVELS, SizePickerModal } from "../../bingo/SizePickerModal";
import { useUpgradeMainBingo } from "../../../hooks/bingos/useBingos";
import { reportError } from "../../../lib/reportError";
import { AppAlert } from "../../../lib/appAlert";
import { getEditionYear, isBingoExpired } from "../../../lib/date";
import { Bingo, GridSize } from "../../../types";
import { SectionCard, sectionRowStyle } from "../sections/SectionCard";
import { TextActionLink } from "../../ui/TextActionLink";
import { Text } from "../../ui/Text";

type Props = {
    mainBingo?: Bingo;
};

export function MainGridSection({ mainBingo }: Readonly<Props>) {
    const [showPicker, setShowPicker] = useState(false);
    const upgrade = useUpgradeMainBingo();
    const router = useRouter();

    const currentSize = mainBingo?.grid_size;
    const currentLevel = GRID_LEVELS.find((l) => l.size === currentSize);

    function handleEditPress() {
        // The API refuses to resize an expired grid: the yearly renewal
        // replaces it a few hours after it ends.
        if (mainBingo && isBingoExpired(mainBingo.valid_until)) {
            const year = getEditionYear(mainBingo.valid_from);
            AppAlert.alert(
                "Ta nouvelle grille arrive 🎉",
                `Ta grille ${year} est terminée. Celle de ${year + 1} sera là dans quelques heures, et tu pourras alors choisir sa taille.`,
            );
            return;
        }
        setShowPicker(true);
    }

    function doUpgrade(newSize: GridSize) {
        if (!mainBingo) return;
        upgrade.mutate(
            { newSize },
            {
                onSuccess: () => router.push(`/bingo/${mainBingo.id}`),
                onError: (error) => {
                    reportError("Error upgrading main bingo:", error);
                    AppAlert.alert(
                        "Erreur",
                        "Impossible de modifier la grille annuelle",
                    );
                },
            },
        );
    }

    function handleSelect(newSize: GridSize) {
        if (!mainBingo) return;
        setShowPicker(false);

        if (newSize < mainBingo.grid_size) {
            const lostCount = mainBingo.cells.filter(
                (c) => c.completed && c.position >= newSize,
            ).length;

            if (lostCount > 0) {
                const plural = lostCount > 1;
                Alert.alert(
                    "Attention 👀",
                    `${lostCount} livre${plural ? "s" : ""} ajouté${plural ? "s" : ""} à ta grille actuelle ${plural ? "seront déplacés" : "sera déplacé"} dans l'onglet "Lus" de ta bibliothèque car ${plural ? "ces thèmes n'existent" : "ce thème n'existe"} pas dans la grille plus petite. Cette action est irréversible.`,
                    [
                        {
                            text: "Continuer",
                            onPress: () => doUpgrade(newSize),
                        },
                        { text: "Annuler", style: "cancel" },
                    ],
                );
                return;
            }
        }

        doUpgrade(newSize);
    }

    return (
        <>
            <SectionCard
                label="Ma grille annuelle"
                accessibilityLabel="Grille annuelle"
            >
                <View style={sectionRowStyle.row}>
                    <Text
                        style={sectionRowStyle.value}
                        accessibilityLabel={
                            currentLevel
                                ? currentLevel.name
                                : "Aucune grille sélectionnée"
                        }
                    >
                        {currentLevel ? currentLevel.name : "—"}
                    </Text>
                    {!!mainBingo && (
                        <TextActionLink
                            label="Modifier"
                            onPress={handleEditPress}
                            accessibilityLabel="Modifier la grille annuelle"
                        />
                    )}
                </View>
            </SectionCard>

            <SizePickerModal
                visible={showPicker}
                onSelect={handleSelect}
                onClose={() => setShowPicker(false)}
                excludeSize={mainBingo?.grid_size}
            />
        </>
    );
}
