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
    reopenable?: boolean; // retardataire card flow
    showComingSoonBadge?: boolean;
};

export function TemplateCard({
    template,
    status,
    onAdd,
    isPending,
    unlockable = false,
    reopenable = false,
    showComingSoonBadge = false,
}: Readonly<Props>) {
    const isActionable =
        status === "valid" ||
        (unlockable && status === "coming_soon") ||
        (reopenable && status === "expired");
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
                        accessibilityLabel={ACTIONS[status].label(
                            template.title,
                        )}
                        accessibilityState={{ disabled: isPending }}
                    >
                        <Ionicons
                            name={ACTIONS[status].icon}
                            size={18}
                            color={Colors.inverseInk}
                        />
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
}

const ACTIONS: Record<
    TemplateStatus,
    { label: (title: string) => string; icon: keyof typeof Ionicons.glyphMap }
> = {
    valid: { label: (t) => `Ajouter la grille ${t}`, icon: "add-outline" },
    coming_soon: {
        label: (t) => `Débloquer la grille ${t} en avant-première`,
        icon: "lock-open-outline",
    },
    expired: {
        label: (t) => `Rouvrir la grille ${t} pendant 1 mois`,
        icon: "time-outline",
    },
};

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
