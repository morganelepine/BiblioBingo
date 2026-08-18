import { useState } from "react";
import { Alert, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { GRID_LEVELS, SizePickerModal } from "../../bingo/SizePickerModal";
import { useUpgradeMainBingo } from "../../../hooks/bingos/useBingos";
import { reportError } from "../../../lib/reportError";
import { AppAlert } from "../../../lib/appAlert";
import { Bingo, GridSize } from "../../../types";
import { SectionCard, sectionRowStyle } from "../sections/SectionCard";
import { TextActionLink } from "../sections/TextActionLink";

type Props = {
    mainBingo?: Bingo;
};

export function MainGridSection({ mainBingo }: Readonly<Props>) {
    const [showPicker, setShowPicker] = useState(false);
    const upgrade = useUpgradeMainBingo();
    const router = useRouter();

    const currentSize = mainBingo?.grid_size;
    const currentLevel = GRID_LEVELS.find((l) => l.size === currentSize);

    function doUpgrade(newSize: GridSize) {
        if (!mainBingo) return;
        upgrade.mutate(
            {
                bingoId: mainBingo.id,
                newSize,
                currentSize: mainBingo.grid_size,
            },
            {
                onSuccess: () => router.push(`/bingo/${mainBingo.id}`),
                onError: () => {
                    reportError("Error upgrading main bingo:", upgrade.error);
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
                    `${lostCount} livre${plural ? "s" : ""} ajouté${plural ? "s" : ""} à ta grille actuelle ${plural ? "seront déplacés" : "sera déplacé"} dans l'onglet "À caser" de ta bibliothèque car ${plural ? "ces thèmes n'existent" : "ce thème n'existe"} pas dans la grille plus petite. Cette action est irréversible.`,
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
                            onPress={() => setShowPicker(true)}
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
