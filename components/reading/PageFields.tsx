import { StyleSheet, Text, TextInput, View } from "react-native";
import { Colors, FontSize, Spacing } from "../../constants/theme";
import type { ReadingProgressFields } from "../../hooks/reading/useReadingProgressFields";
import { formStyles } from "../ui/formStyles";

type Props = {
    fields: ReadingProgressFields;
    autoFocus?: boolean;
};

/** "Page … / Nombre de pages …", side by side. */
export function PageFields({ fields, autoFocus }: Readonly<Props>) {
    return (
        <View style={styles.fields}>
            <PageField
                label="Page"
                value={fields.current}
                onChange={fields.setCurrent}
                autoFocus={autoFocus}
            />
            <Text style={styles.of} accessibilityElementsHidden>
                /
            </Text>
            <PageField
                label="Nombre de pages"
                value={fields.total}
                onChange={fields.setTotal}
                placeholder="?"
            />
        </View>
    );
}

function PageField({
    label,
    value,
    onChange,
    placeholder,
    autoFocus,
}: Readonly<{
    label: string;
    value: string;
    onChange: (text: string) => void;
    placeholder?: string;
    autoFocus?: boolean;
}>) {
    return (
        <View style={styles.field}>
            <Text style={formStyles.fieldLabel}>{label}</Text>
            <TextInput
                style={formStyles.input}
                value={value}
                onChangeText={(text) => onChange(text.replace(/\D/g, ""))}
                placeholder={placeholder}
                placeholderTextColor={Colors.inkSubtle}
                keyboardType="number-pad"
                maxLength={5}
                autoFocus={autoFocus}
                accessibilityLabel={label}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    fields: { flexDirection: "row", alignItems: "flex-end", gap: Spacing.sm },
    field: { flex: 1, gap: Spacing.xxs },
    of: {
        fontSize: FontSize.bodyLg,
        color: Colors.inkSecondary,
        paddingBottom: Spacing.sm,
    },
});
