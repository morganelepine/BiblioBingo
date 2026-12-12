import { StyleSheet, Text, View } from "react-native";
import { Colors, Spacing } from "../../../constants/theme";
import type { BookPage } from "../../../types";
import { StatTile } from "../../ui/StatTile";
import { workTextStyles } from "./workTextStyles";
import { SectionCard } from "../../ui/SectionCard";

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
        <SectionCard label="L'écho des lecteur·ice·s">
            <View style={styles.row}>
                <StatTile
                    value={average}
                    label="Note moyenne"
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
        </SectionCard>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", gap: Spacing.xs },
});
