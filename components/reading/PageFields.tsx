import type { Ref } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import { TextInput } from "../ui/TextInput";
import { Colors, FontSize, Spacing } from "../../constants/theme";
import type { ReadingProgressFields } from "../../hooks/reading/useReadingProgressFields";
import { formStyles } from "../ui/formStyles";

type Props = {
    fields: ReadingProgressFields;
    /** The page field, focused by the sheet once shown. */
    pageRef?: Ref<TextInput>;
};

/** "Page … / Nombre de pages …", side by side. */
export function PageFields({ fields, pageRef }: Readonly<Props>) {
    return (
        <View style={styles.fields}>
            <PageField
                label="Page"
                value={fields.current}
                onChange={fields.setCurrent}
                inputRef={pageRef}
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
    inputRef,
}: Readonly<{
    label: string;
    value: string;
    onChange: (text: string) => void;
    placeholder?: string;
    inputRef?: Ref<TextInput>;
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
                ref={inputRef}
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
