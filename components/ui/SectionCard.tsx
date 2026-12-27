import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "./Text";
import { Spacing } from "../../constants/theme";
import { paperStyles } from "./paperStyles";

type Props = {
    label: string | ReactNode;
    children: ReactNode;
    /** In the top right corner, level with the title. */
    action?: ReactNode;
};

/** Sheet of paper with its title centred on top (stats, book page). */
export function SectionCard({ label, children, action }: Readonly<Props>) {
    return (
        <View style={[paperStyles.card, styles.card]}>
            {typeof label === "string" ? (
                <Text
                    style={[paperStyles.title, styles.title]}
                    accessibilityRole="header"
                >
                    {label}
                </Text>
            ) : (
                label
            )}
            {action ? <View style={styles.action}>{action}</View> : null}
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        marginBottom: Spacing.md,
        gap: Spacing.sm,
    },
    title: {
        textAlign: "center",
        marginBottom: Spacing.xs,
    },
    action: { position: "absolute", top: Spacing.sm, right: Spacing.sm },
});
