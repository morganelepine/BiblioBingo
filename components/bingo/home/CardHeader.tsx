import { StyleSheet, Text, View } from "react-native";
import {
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";

type Props = {
    title: string;
    progress: number;
    titleColor?: string;
};

export function CardHeader({
    title,
    progress,
    titleColor = Colors.ink,
}: Readonly<Props>) {
    return (
        <View style={styles.header}>
            <View style={styles.titleBlock}>
                <Text
                    style={[styles.title, { color: titleColor }]}
                    numberOfLines={2}
                >
                    {title}
                </Text>
            </View>
            <Text style={[styles.progress, { color: titleColor }]}>
                {Math.round(progress * 100)} %
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: Spacing.sm,
    },
    titleBlock: {
        flex: 1,
    },
    title: {
        fontSize: FontSize.bodyXl,
        fontWeight: FontWeight.bold,
    },
    progress: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodyLg,
        opacity: 0.7,
        letterSpacing: 0.6,
    },
});
