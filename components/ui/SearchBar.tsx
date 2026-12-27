import { ReactNode, Ref } from "react";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View, ViewStyle } from "react-native";
import { TextInput } from "./TextInput";
import { BorderRadius, Colors, FontSize, Spacing } from "../../constants/theme";

type SearchBarProps = {
    value: string;
    onChangeText?: (text: string) => void;
    placeholder: string;
    accessibilityLabel: string;
    accessibilityHint?: string;
    onPress?: () => void;
    autoFocus?: boolean;
    rightAccessory?: ReactNode;
    style?: ViewStyle;
    inputRef?: Ref<TextInput>;
};

export function SearchBar({
    value,
    onChangeText,
    placeholder,
    accessibilityLabel,
    accessibilityHint,
    onPress,
    autoFocus,
    rightAccessory,
    style,
    inputRef,
}: Readonly<SearchBarProps>) {
    const row = (
        <View
            style={[styles.row, style]}
            pointerEvents={onPress ? "none" : "auto"}
        >
            <Ionicons name="search-outline" size={18} color={Colors.inkMuted} />
            <TextInput
                ref={inputRef}
                style={styles.input}
                placeholder={placeholder}
                placeholderTextColor={Colors.inkFaint}
                value={value}
                onChangeText={onChangeText}
                returnKeyType="search"
                clearButtonMode="while-editing"
                autoCorrect={false}
                autoFocus={autoFocus}
                editable={!onPress}
                accessibilityLabel={onPress ? undefined : accessibilityLabel}
                accessibilityHint={onPress ? undefined : accessibilityHint}
            />
            {rightAccessory}
        </View>
    );

    if (!onPress) {
        return row;
    }

    return (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
        >
            {row}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: Colors.surfaceSoft,
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.md,
        gap: Spacing.xs,
    },
    input: {
        flex: 1,
        paddingVertical: Spacing.sm + 2,
        fontSize: FontSize.body,
        color: Colors.ink,
    },
});
