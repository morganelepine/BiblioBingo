import { Ionicons } from "@expo/vector-icons";
import { ComponentProps } from "react";
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    ViewStyle,
} from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    Spacing,
} from "../../constants/theme";

export type TabItem<T extends string> = {
    key: T;
    label: string;
    accessibilityLabel?: string;
    /** Renders this Ionicons glyph instead of the text label — `label`/
     * `accessibilityLabel` still back the accessible name. */
    icon?: ComponentProps<typeof Ionicons>["name"];
};

type Props<T extends string> = {
    tabs: TabItem<T>[];
    active: T;
    onChange: (tab: T) => void;
    style?: ViewStyle;
};

export function TabSwitcher<T extends string>({
    tabs,
    active,
    onChange,
    style,
}: Readonly<Props<T>>) {
    return (
        <View style={[styles.tabRow, style]}>
            {tabs.map((tab) => {
                const selected = tab.key === active;
                return (
                    <TouchableOpacity
                        key={tab.key}
                        style={[
                            styles.tabButton,
                            selected && styles.tabButtonActive,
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
                                color={selected ? Colors.onPrimary : Colors.ink}
                            />
                        ) : (
                            <Text
                                style={[
                                    styles.tabButtonText,
                                    selected && styles.tabButtonTextActive,
                                ]}
                            >
                                {tab.label}
                            </Text>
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
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.xs,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: `${Colors.ink}0D`,
    },
    tabButtonActive: {
        backgroundColor: Colors.ink,
    },
    tabButtonIcon: {
        flex: 0,
        paddingHorizontal: Spacing.md,
    },
    tabButtonText: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.ink,
        textTransform: "uppercase",
        letterSpacing: 0.4,
    },
    tabButtonTextActive: {
        color: Colors.onPrimary,
    },
});
