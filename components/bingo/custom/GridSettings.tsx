import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Colors, Spacing } from "../../../constants/theme";
import {
    CUSTOM_GRID_SIZES,
    useGridDraft,
} from "../../../hooks/bingos/useGridDraft";
import { DateField } from "../../books/forms/DateField";
import { formStyles } from "../../ui/formStyles";
import { PillButton } from "../../ui/PillButton";
import { PreferenceSwitch } from "../../ui/PreferenceSwitch";
import { Text } from "../../ui/Text";
import { TextInput } from "../../ui/TextInput";

// Same limit as the API.
const TITLE_MAX_LENGTH = 60;
const DEFAULT_DURATION_MONTHS = 3;

type Props = {
    draft: ReturnType<typeof useGridDraft>;
    /** The size and the end date are chosen once, at creation. */
    isNew: boolean;
    /** null for a grid without an end date. */
    endDate: Date | null;
    onChangeEndDate: (date: Date | null) => void;
};

function getDefaultEndDate(): Date {
    const date = new Date();
    date.setMonth(date.getMonth() + DEFAULT_DURATION_MONTHS);
    return date;
}

export function GridSettings({
    draft,
    isNew,
    endDate,
    onChangeEndDate,
}: Readonly<Props>) {
    const [showPicker, setShowPicker] = useState(false);

    return (
        <View style={styles.settings}>
            <Text style={formStyles.fieldLabel}>Titre *</Text>
            <TextInput
                style={formStyles.input}
                placeholder="Ex : Mon été au frais"
                placeholderTextColor={Colors.inkFaint}
                value={draft.title}
                onChangeText={draft.setTitle}
                maxLength={TITLE_MAX_LENGTH}
                returnKeyType="done"
                accessibilityLabel="Titre de la grille, obligatoire"
            />

            {isNew && (
                <>
                    <Text style={formStyles.fieldLabel}>Nombre de cases</Text>
                    <View style={styles.sizes} accessibilityRole="radiogroup">
                        {CUSTOM_GRID_SIZES.map((size) => (
                            <PillButton
                                key={size}
                                label={String(size)}
                                variant={
                                    size === draft.size ? "filled" : "outline"
                                }
                                onPress={() => draft.setSize(size)}
                                accessibilityRole="radio"
                                accessibilityLabel={`${size} cases`}
                                accessibilityState={{
                                    checked: size === draft.size,
                                }}
                            />
                        ))}
                    </View>

                    <View style={styles.endDate}>
                        <Text style={formStyles.fieldLabel}>
                            Fixer une date de fin
                        </Text>
                        <PreferenceSwitch
                            value={!!endDate}
                            onValueChange={(on) =>
                                onChangeEndDate(on ? getDefaultEndDate() : null)
                            }
                            accessibilityLabel="Fixer une date de fin"
                        />
                    </View>
                    {endDate && (
                        <DateField
                            label="Date de fin"
                            value={endDate}
                            onChange={onChangeEndDate}
                            open={showPicker}
                            setOpen={setShowPicker}
                            minimumDate={new Date()}
                        />
                    )}
                </>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    settings: {
        gap: Spacing.xs,
        paddingHorizontal: Spacing.lg,
        paddingTop: Spacing.sm,
    },
    sizes: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
    endDate: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingRight: Spacing.xs,
    },
});
