import { StyleSheet, View, Text } from "react-native";
import { Colors, FontSize } from "../../../constants/theme";
import { useUpdateShowBookCovers } from "../../../hooks/profile/useProfile";
import { PreferenceSwitch } from "../../ui/PreferenceSwitch";
import { SectionCard } from "../sections/SectionCard";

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
            <View style={styles.row}>
                <Text
                    style={styles.value}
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

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    value: {
        fontSize: FontSize.bodyXs,
        color: Colors.ink,
        flex: 1,
    },
});
