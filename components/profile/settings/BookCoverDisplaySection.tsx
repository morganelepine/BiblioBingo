import { View } from "react-native";
import { useUpdateShowBookCovers } from "../../../hooks/profile/useProfile";
import { PreferenceSwitch } from "../../ui/PreferenceSwitch";
import { SectionCard } from "../sections/SectionCard";
import { preferenceRowStyles } from "./preferenceRowStyles";
import { Text } from "../../ui/Text";

interface Props {
    enabled?: boolean;
}

export function BookCoverDisplaySection({ enabled }: Readonly<Props>) {
    const updateShowBookCovers = useUpdateShowBookCovers();

    return (
        <SectionCard
            label="Affichage des grilles"
            accessibilityLabel="Affichage des cases complétées"
        >
            <View style={preferenceRowStyles.row}>
                <Text
                    style={preferenceRowStyles.value}
                    accessibilityLabel="Afficher la couverture du livre sur les cases complétées"
                >
                    Afficher la couverture du livre sur les&nbsp;cases
                    complétées
                </Text>
                <PreferenceSwitch
                    value={!!enabled}
                    onValueChange={(value) =>
                        updateShowBookCovers.mutate(value)
                    }
                    disabled={updateShowBookCovers.isPending}
                    accessibilityLabel="Afficher la couverture du livre sur les cases complétées"
                />
            </View>
        </SectionCard>
    );
}
