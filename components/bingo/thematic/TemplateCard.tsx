import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
    pickBlockColor,
} from "../../../constants/theme";
import { formatShortDate } from "../../../lib/date";
import { ThematicTemplate } from "../../../types";

export type TemplateStatus = "valid" | "coming_soon" | "expired";

type Props = {
    template: ThematicTemplate;
    status: TemplateStatus;
    onAdd: (t: ThematicTemplate) => void;
    isPending: boolean;
    unlockable?: boolean; // avant-première card flow
    showComingSoonBadge?: boolean;
};

export function TemplateCard({
    template,
    status,
    onAdd,
    isPending,
    unlockable = false,
    showComingSoonBadge = false,
}: Readonly<Props>) {
    const isActionable =
        status === "valid" || (unlockable && status === "coming_soon");
    const isDisabled = !isActionable;
    const accent = pickBlockColor(template.id);
    const dateRange = `${formatShortDate(template.valid_from)} → ${formatShortDate(template.valid_until)} · ${template.grid_size} cases`;

    return (
        <View
            style={[
                styles.card,
                { backgroundColor: isDisabled ? Colors.surfaceSoft : accent },
            ]}
        >
            {status === "coming_soon" && showComingSoonBadge && (
                <Text style={[styles.eyebrow, styles.eyebrowComingSoon]}>
                    À venir
                </Text>
            )}

            <View style={styles.cardBody}>
                <View style={styles.cardInfo}>
                    <Text
                        style={[
                            styles.cardTitle,
                            isDisabled && styles.cardTitleDimmed,
                        ]}
                    >
                        {template.title}
                    </Text>
                    <Text
                        style={[
                            styles.cardSub,
                            isDisabled && styles.cardSubDimmed,
                        ]}
                    >
                        {dateRange}
                    </Text>
                </View>

                {isActionable && (
                    <TouchableOpacity
                        style={styles.addBtn}
                        onPress={() => onAdd(template)}
                        disabled={isPending}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessibilityLabel={
                            status === "valid"
                                ? `Ajouter la grille ${template.title}`
                                : `Débloquer la grille ${template.title} en avant-première`
                        }
                        accessibilityState={{ disabled: isPending }}
                    >
                        <Ionicons
                            name={
                                status === "valid"
                                    ? "add-outline"
                                    : "lock-open-outline"
                            }
                            size={18}
                            color={Colors.inverseInk}
                        />
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: BorderRadius.lg,
        padding: Spacing.md,
        gap: Spacing.xxs,
    },
    eyebrow: {
        fontFamily: FontFamily.mono,
        fontSize: 10,
        letterSpacing: 1,
        textTransform: "uppercase",
        paddingVertical: Spacing.xxs,
        paddingHorizontal: Spacing.xs,
        alignSelf: "flex-start",
        borderRadius: BorderRadius.pill,
    },
    eyebrowComingSoon: {
        backgroundColor: Colors.blockBlue,
    },
    cardBody: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
    },
    cardInfo: {
        flex: 1,
        gap: Spacing.xxs,
    },
    cardTitle: {
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.bold,
    },
    cardTitleDimmed: {
        opacity: 0.45,
    },
    cardSub: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.ink,
        letterSpacing: 0.3,
        textTransform: "uppercase",
    },
    cardSubDimmed: {
        opacity: 0.35,
    },
    addBtn: {
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.pill,
        padding: Spacing.xs,
    },
});
