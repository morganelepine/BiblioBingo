import { Ionicons } from "@expo/vector-icons";
import { forwardRef, useState } from "react";
import {
    StyleSheet,
    TextInputProps,
    TouchableOpacity,
    View,
} from "react-native";
import { TextInput } from "./TextInput";
import { Colors, Spacing } from "../../constants/theme";
import { formStyles } from "./formStyles";

type Props = {
    value: string;
    onChangeText: (text: string) => void;
    placeholder?: string;
    accessibilityLabel?: string;
    returnKeyType?: TextInputProps["returnKeyType"];
    onSubmitEditing?: () => void;
    autoComplete?: TextInputProps["autoComplete"];
    textContentType?: TextInputProps["textContentType"];
};

export const PasswordInput = forwardRef<TextInput, Readonly<Props>>(
    function PasswordInput(
        {
            value,
            onChangeText,
            placeholder = "Mot de passe",
            accessibilityLabel = "Mot de passe",
            returnKeyType = "done",
            onSubmitEditing,
            autoComplete = "current-password",
            textContentType = "password",
        },
        ref,
    ) {
        const [show, setShow] = useState(false);
        return (
            <View style={styles.row}>
                <TextInput
                    ref={ref}
                    style={[formStyles.input, styles.inputPadded]}
                    value={value}
                    onChangeText={onChangeText}
                    placeholder={placeholder}
                    placeholderTextColor={Colors.inkFaint}
                    secureTextEntry={!show}
                    accessibilityLabel={accessibilityLabel}
                    autoComplete={autoComplete}
                    textContentType={textContentType}
                    returnKeyType={returnKeyType}
                    onSubmitEditing={onSubmitEditing}
                />
                <TouchableOpacity
                    style={styles.toggle}
                    onPress={() => setShow((v) => !v)}
                    accessibilityRole="button"
                    accessibilityLabel={
                        show
                            ? "Masquer le mot de passe"
                            : "Afficher le mot de passe"
                    }
                >
                    <Ionicons
                        name={show ? "eye-off-outline" : "eye-outline"}
                        size={20}
                        color={Colors.inkFaint}
                    />
                </TouchableOpacity>
            </View>
        );
    },
);

const styles = StyleSheet.create({
    row: { position: "relative" },
    inputPadded: { paddingRight: 48 },
    toggle: {
        position: "absolute",
        right: Spacing.md,
        top: 0,
        bottom: 0,
        justifyContent: "center",
    },
});
