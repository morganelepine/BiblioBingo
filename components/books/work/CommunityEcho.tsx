import { StyleSheet, Text, View } from "react-native";
import { Colors, Spacing } from "../../../constants/theme";
import type { BookPage } from "../../../types";
import { StatTile } from "../../ui/StatTile";
import { WorkSection, workTextStyles } from "./WorkSection";

type Props = { community: BookPage["community"] };

function readersLabel(readers: number) {
    return readers > 1 ? "Lecteur·ice·s" : "Lecteur·ice";
}

export function CommunityEcho({ community }: Readonly<Props>) {
    const { readers, average_rating } = community;
    const average =
        average_rating === null
            ? "—/5"
            : `${average_rating.toLocaleString("fr-FR")}/5`;

    return (
        <WorkSection eyebrow="L'écho des lecteur·ice·s">
            <View style={styles.row}>
                <StatTile
                    value={average}
                    label="Note de la commu"
                    color={Colors.blockPink}
                />
                <StatTile
                    value={readers}
                    label={readersLabel(readers)}
                    color={Colors.blockOrange}
                />
            </View>
            {average_rating === null ? (
                <Text style={workTextStyles.muted}>
                    {readers === 0
                        ? "Personne ne l'a encore lu ici : tu pourrais être la première trace."
                        : "Pas encore assez de notes de la communauté."}
                </Text>
            ) : null}
        </WorkSection>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", gap: Spacing.xs },
});
