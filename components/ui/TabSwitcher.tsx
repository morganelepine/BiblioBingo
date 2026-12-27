import { Ionicons } from "@expo/vector-icons";
import { ComponentProps } from "react";
import { StyleSheet, TouchableOpacity, View, ViewStyle } from "react-native";
import { Text } from "./Text";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";

export type TabItem<T extends string> = {
    key: T;
    label: string;
    accessibilityLabel?: string;
    /** Renders this Ionicons glyph instead of the text label — `label`/
     * `accessibilityLabel` still back the accessible name. */
    icon?: ComponentProps<typeof Ionicons>["name"];
    /** Ends the label with the same heart as the ratings: needs an
     * `accessibilityLabel` spelling it out. */
    endsWithHeart?: boolean;
};

type Props<T extends string> = {
    tabs: TabItem<T>[];
    active: T;
    onChange: (tab: T) => void;
    /** Tabs within a tab: a lighter selection. */
    secondary?: boolean;
    style?: ViewStyle;
};

export function TabSwitcher<T extends string>({
    tabs,
    active,
    onChange,
    secondary = false,
    style,
}: Readonly<Props<T>>) {
    return (
        <View style={[styles.tabRow, style]}>
            {tabs.map((tab) => {
                const selected = tab.key === active;
                const isDark = selected && !secondary;
                return (
                    <TouchableOpacity
                        key={tab.key}
                        style={[
                            styles.tabButton,
                            selected &&
                                (secondary
                                    ? styles.tabButtonSecondary
                                    : styles.tabButtonActive),
                            tab.icon && styles.tabButtonIcon,
                        ]}
                        onPress={() => onChange(tab.key)}
                        accessibilityRole="tab"
                        accessibilityLabel={tab.accessibilityLabel ?? tab.label}
                        accessibilityState={{ selected }}
                    >
                        {tab.icon ? (
                            <Ionicons
                                name={tab.icon}
                                size={18}
                                color={isDark ? Colors.onPrimary : Colors.ink}
                            />
                        ) : (
                            <Text
                                style={[
                                    styles.tabButtonText,
                                    selected && styles.tabButtonTextSelected,
                                    isDark && styles.tabButtonTextActive,
                                ]}
                            >
                                {tab.label}
                            </Text>
                        )}
                        {tab.endsWithHeart && (
                            <Ionicons
                                name="heart"
                                size={14}
                                color={Colors.accentCoral}
                            />
                        )}
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    tabRow: {
        flexDirection: "row",
        gap: Spacing.xs,
    },
    tabButton: {
        flex: 1,
        flexDirection: "row",
        gap: Spacing.xxs,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.xs,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: Colors.hairlineSoft,
    },
    tabButtonActive: {
        backgroundColor: Colors.ink,
    },
    tabButtonSecondary: {
        backgroundColor: Colors.blockSalmon,
    },
    tabButtonIcon: {
        flex: 0,
        paddingHorizontal: Spacing.md,
    },
    tabButtonText: {
        fontSize: FontSize.caption,
        color: Colors.ink,
        textTransform: "uppercase",
        letterSpacing: 0.4,
    },
    tabButtonTextSelected: {
        fontWeight: FontWeight.bold,
    },
    tabButtonTextActive: {
        color: Colors.onPrimary,
    },
});
