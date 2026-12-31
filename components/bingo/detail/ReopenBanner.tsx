import { StyleSheet, View } from "react-native";
import { LATE_CARD } from "../../ui/CardIcon";
import { PlayingCard } from "../../ui/PlayingCard";
import { GridBanner } from "./GridBanner";

type Props = {
    onPress: () => void;
    isPending: boolean;
};

/** Offers a "late" card on an expired grid. */
export function ReopenBanner(props: Readonly<Props>) {
    return (
        <GridBanner
            {...props}
            title="Grille expirée"
            description={"Rouvre-la pendant 1\u00A0mois"}
            action="Jouer"
            accessibilityLabel="Jouer une carte Retardataire pour rouvrir cette grille pendant 1 mois"
        >
            <View style={styles.card}>
                <PlayingCard cardType={LATE_CARD} width={44} />
            </View>
        </GridBanner>
    );
}

const styles = StyleSheet.create({
    card: { transform: [{ rotate: "-6deg" }] },
});
