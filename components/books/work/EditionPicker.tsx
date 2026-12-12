import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useState } from "react";
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import {
    BorderRadius,
    Colors,
    CoverSize,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import type { WorkEdition } from "../../../types";
import { formStyles } from "../../ui/formStyles";
import { ModalSheet } from "../../ui/ModalSheet";
import { editionSummary } from "./editionLabels";
import { workTextStyles } from "./workTextStyles";

type Props = {
    editions: WorkEdition[];
    current: WorkEdition;
    onPick: (edition: WorkEdition) => void;
    disabled: boolean;
};

export function EditionPicker({
    editions,
    current,
    onPick,
    disabled,
}: Readonly<Props>) {
    const [open, setOpen] = useState(false);
    const currentLabel = editionSummary(current) || current.title;

    return (
        <View>
            <View style={styles.labelRow}>
                <Text style={styles.label}>Mon édition</Text>
            </View>
            <TouchableOpacity
                style={[formStyles.input, styles.field]}
                onPress={() => setOpen(true)}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={`Mon édition : ${currentLabel}. Changer d'édition`}
                accessibilityState={{ disabled }}
            >
                <Text style={styles.fieldText} numberOfLines={1}>
                    {currentLabel}
                </Text>
                <Ionicons
                    name="chevron-down"
                    size={16}
                    color={Colors.inkSecondary}
                />
            </TouchableOpacity>

            <ModalSheet visible={open} onClose={() => setOpen(false)}>
                <ScrollView contentContainerStyle={styles.sheet}>
                    <Text style={styles.sheetTitle} accessibilityRole="header">
                        Quelle édition as-tu lue ?
                    </Text>
                    {editions.map((edition) => {
                        const selected = edition.id === current.id;
                        return (
                            <TouchableOpacity
                                key={edition.id}
                                style={[
                                    styles.row,
                                    selected && styles.selected,
                                ]}
                                onPress={() => {
                                    setOpen(false);
                                    if (!selected) onPick(edition);
                                }}
                                accessibilityRole="radio"
                                accessibilityState={{ selected }}
                                accessibilityLabel={[
                                    edition.title,
                                    editionSummary(edition),
                                ]
                                    .filter(Boolean)
                                    .join(", ")}
                            >
                                {edition.cover_url ? (
                                    <Image
                                        source={{ uri: edition.cover_url }}
                                        style={styles.cover}
                                        contentFit="cover"
                                        accessible={false}
                                    />
                                ) : (
                                    <View style={styles.cover} />
                                )}
                                <View style={styles.rowText}>
                                    <Text
                                        style={styles.rowTitle}
                                        numberOfLines={2}
                                    >
                                        {edition.title}
                                    </Text>
                                    <Text style={workTextStyles.muted}>
                                        {editionSummary(edition)}
                                    </Text>
                                </View>
                                {selected ? (
                                    <Ionicons
                                        name="checkmark-circle"
                                        size={20}
                                        color={Colors.ink}
                                    />
                                ) : null}
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            </ModalSheet>
        </View>
    );
}

const styles = StyleSheet.create({
    labelRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.xxs,
        marginBottom: Spacing.xs,
    },
    label: {
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
    field: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: Spacing.xs,
    },
    fieldText: { flex: 1, fontSize: FontSize.bodySm, color: Colors.ink },
    sheet: {
        gap: Spacing.xs,
        paddingBottom: Spacing.lg,
        paddingHorizontal: Spacing.lg,
    },
    sheetTitle: {
        fontSize: FontSize.bodyLg,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        marginBottom: Spacing.xs,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
        padding: Spacing.xs,
        borderRadius: BorderRadius.md,
        borderWidth: 1,
        borderColor: Colors.hairline,
    },
    selected: { borderColor: Colors.ink },
    cover: {
        ...CoverSize.thumb,
        borderRadius: BorderRadius.xs,
        backgroundColor: Colors.hairline,
    },
    rowText: { flex: 1, gap: Spacing.micro },
    rowTitle: {
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
});
