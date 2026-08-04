import { StyleSheet, Text } from "react-native";
import {
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
} from "../../../constants/theme";

type Props = {
    completed: number;
    total: number;
    color?: string;
    marginTop?: number;
    suffix?: string;
};

function getCaptionText(completed: number, total: number): string {
    if (completed === total && total > 0) return "Bingo terminé !";
    const remaining = total - completed;
    const plural = remaining > 1 ? "s" : "";
    return `${remaining} case${plural} vide${plural}`;
}

export function CardCaption({
    completed,
    total,
    color = Colors.ink,
    marginTop = 2,
    suffix,
}: Readonly<Props>) {
    const text = getCaptionText(completed, total);
    return (
        <Text style={[styles.caption, { color, marginTop }]}>
            {suffix && completed !== total ? `${text} · ${suffix}` : text}
        </Text>
    );
}

const styles = StyleSheet.create({
    caption: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        fontWeight: FontWeight.regular,
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
});
