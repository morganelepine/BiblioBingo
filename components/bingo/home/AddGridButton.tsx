import { TapeButton } from "../../ui/TapeButton";

type Props = {
    onPress: () => void;
};

export function AddGridButton({ onPress }: Readonly<Props>) {
    return (
        <TapeButton
            label="Ajouter une grille"
            accessibilityLabel="Ajouter une grille thématique"
            onPress={onPress}
        />
    );
}
