import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../../ui/Text";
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
import { CardType, ThematicTemplate } from "../../../types";
import { PlayingCard } from "../../ui/PlayingCard";

export type TemplateStatus = "valid" | "coming_soon" | "expired";

type Props = {
    template: ThematicTemplate;
    status: TemplateStatus;
    onAdd: (t: ThematicTemplate) => void;
    isPending: boolean;
    unlockable?: boolean; // avant-première card flow
    reopenable?: boolean; // retardataire card flow
    showComingSoonBadge?: boolean;
    /** Drawn as the button, where the list isn't already about playing it. */
    cardToPlay?: Pick<CardType, "code" | "icon">;
};

// One light color for every upcoming grid: the card drawn on it is dark enough.
function getBackground(templateId: string, status: TemplateStatus): string {
    return status === "coming_soon"
        ? Colors.blockLavender
        : pickBlockColor(templateId);
}

export function TemplateCard({
    template,
    status,
    onAdd,
    isPending,
    unlockable = false,
    reopenable = false,
    showComingSoonBadge = false,
    cardToPlay,
}: Readonly<Props>) {
    const isActionable =
        status === "valid" ||
        (unlockable && status === "coming_soon") ||
        (reopenable && status === "expired");
    const isDisabled = !isActionable;
    const dateRange = `${formatShortDate(template.valid_from)} → ${formatShortDate(template.valid_until)} · ${template.grid_size} cases`;

    return (
        <View
            style={[
                styles.card,
                { backgroundColor: getBackground(template.id, status) },
            ]}
        >
            <View style={styles.cardInfo}>
                {status === "coming_soon" && showComingSoonBadge && (
                    <Text style={[styles.eyebrow, styles.eyebrowComingSoon]}>
                        À venir
                    </Text>
                )}
                <Text
                    style={[
                        styles.cardTitle,
                        isDisabled && styles.cardTitleDimmed,
                    ]}
                >
                    {template.title}
                </Text>
                <Text
                    style={[styles.cardSub, isDisabled && styles.cardSubDimmed]}
                >
                    {dateRange}
                </Text>
            </View>

            {isActionable && (
                <TouchableOpacity
                    style={cardToPlay ? styles.playBtn : styles.addBtn}
                    onPress={() => onAdd(template)}
                    disabled={isPending}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={
                        cardToPlay
                            ? `Jouer une carte pour débloquer la grille ${template.title}`
                            : ACTIONS[status].label(template.title)
                    }
                    accessibilityState={{ disabled: isPending }}
                >
                    {cardToPlay ? (
                        <>
                            <View style={styles.playingCard}>
                                <PlayingCard cardType={cardToPlay} width={44} />
                            </View>
                            <Text style={styles.playText}>Jouer</Text>
                        </>
                    ) : (
                        <Ionicons
                            name={ACTIONS[status].icon}
                            size={18}
                            color={Colors.inverseInk}
                        />
                    )}
                </TouchableOpacity>
            )}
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
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
    },
    eyebrow: {
        fontSize: 10,
        letterSpacing: 1,
        textTransform: "uppercase",
        paddingVertical: Spacing.xxs,
        paddingHorizontal: Spacing.xs,
        alignSelf: "flex-start",
        borderRadius: BorderRadius.pill,
    },
    eyebrowComingSoon: {
        backgroundColor: Colors.blockPowder,
    },
    cardInfo: {
        flex: 1,
        gap: Spacing.xxs,
    },
    cardTitle: {
        fontSize: FontSize.bodySm,
        fontFamily: FontFamily.heading,
    },
    cardTitleDimmed: {
        opacity: 0.45,
    },
    cardSub: {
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
    playBtn: {
        alignItems: "center",
        gap: Spacing.xxs,
        // Into the block's padding, so the card doesn't make it taller.
        marginVertical: -Spacing.xs,
    },
    playingCard: { transform: [{ rotate: "6deg" }] },
    playText: {
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
});
