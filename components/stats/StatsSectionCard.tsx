import { StyleSheet, Text, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    Spacing,
} from "../../constants/theme";

type Props = {
    label: string | React.ReactNode;
    children: React.ReactNode;
};

export function StatsSectionCard({ label, children }: Readonly<Props>) {
    return (
        <View style={styles.card}>
            {typeof label === "string" ? (
                <Text style={styles.title}>{label}</Text>
            ) : (
                label
            )}
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.md,
        padding: Spacing.md,
        marginBottom: Spacing.md,
        gap: Spacing.sm,
    },
    title: {
        fontFamily: FontFamily.mono,
        fontSize: 13,
        color: Colors.ink,
        textTransform: "uppercase",
        letterSpacing: 0.4,
        textAlign: "center",
        marginBottom: Spacing.xs,
    },
});
