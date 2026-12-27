import { StyleSheet } from "react-native";
import { Text } from "../../ui/Text";
import { Colors, FontSize } from "../../../constants/theme";

type Props = {
    completed: number;
    total: number;
};

function getCaptionText(completed: number, total: number): string {
    if (completed === total && total > 0) return "Bingo terminé !";
    const remaining = total - completed;
    const plural = remaining > 1 ? "s" : "";
    return `${remaining} case${plural} vide${plural}`;
}

export function CardCaption({ completed, total }: Readonly<Props>) {
    return (
        <Text style={styles.caption}>{getCaptionText(completed, total)}</Text>
    );
}

const styles = StyleSheet.create({
    caption: {
        color: Colors.inkSecondary,
        fontSize: FontSize.bodyXs,
        textAlign: "center",
    },
});
