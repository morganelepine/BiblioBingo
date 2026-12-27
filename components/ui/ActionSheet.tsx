import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Text";
import { Colors, FontSize, Spacing } from "../../constants/theme";
import { formStyles } from "./formStyles";
import { ModalSheet } from "./ModalSheet";

export type SheetAction = {
    label: string;
    icon: ComponentProps<typeof Ionicons>["name"];
    onPress: () => void;
    destructive?: boolean;
};

type Props = {
    visible: boolean;
    title: string;
    actions: SheetAction[];
    onClose: () => void;
};

/** A titled list of actions in a bottom sheet. */
export function ActionSheet({
    visible,
    title,
    actions,
    onClose,
}: Readonly<Props>) {
    return (
        <ModalSheet visible={visible} onClose={onClose}>
            <View style={styles.sheet}>
                <Text style={formStyles.sheetTitle} accessibilityRole="header">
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
    action: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
        paddingVertical: Spacing.sm,
    },
    label: { fontSize: FontSize.body },
});
