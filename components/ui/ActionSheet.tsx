import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Colors, FontSize, FontWeight, Spacing } from "../../constants/theme";
import { ModalSheet } from "./ModalSheet";

export type SheetAction = {
    label: string;
    icon: ComponentProps<typeof Ionicons>["name"];
    onPress: () => void;
    destructive?: boolean;
};

type Props = {
    title: string | null;
    actions: SheetAction[];
    onClose: () => void;
};

/** A titled list of actions in a bottom sheet; visible while title is set. */
export function ActionSheet({ title, actions, onClose }: Readonly<Props>) {
    return (
        <ModalSheet visible={title !== null} onClose={onClose}>
            <View style={styles.sheet}>
                <Text style={styles.title} accessibilityRole="header">
                    {title}
                </Text>
                {actions.map((action) => {
                    const color = action.destructive
                        ? Colors.semanticError
                        : Colors.ink;
                    return (
                        <TouchableOpacity
                            key={action.label}
                            style={styles.action}
                            onPress={() => {
                                onClose();
                                action.onPress();
                            }}
                            accessibilityRole="button"
                            accessibilityLabel={action.label}
                        >
                            <Ionicons
                                name={action.icon}
                                size={20}
                                color={color}
                            />
                            <Text style={[styles.label, { color }]}>
                                {action.label}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </ModalSheet>
    );
}

const styles = StyleSheet.create({
    sheet: { paddingBottom: Spacing.md, paddingHorizontal: Spacing.lg },
    title: {
        fontSize: FontSize.bodyLg,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        marginBottom: Spacing.xs,
    },
    action: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
        paddingVertical: Spacing.sm,
    },
    label: { fontSize: FontSize.body },
});
